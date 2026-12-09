// Staff (bill creator) logins backed by Firebase Auth.
//
// Each staff member has:
//   - a Firebase Auth account (email/password). The email is generated
//     (staff.<name>.<random>@zaikowholesale.app) and is only a login id;
//   - creators/{uid}: their profile, permissions and active flag. The
//     Firestore / Storage rules let a signed-in user in only while this record
//     exists and active == true (the admin instead has the "billing" claim);
//   - staffLogins/{username}: { email, uid }, so the login page can turn the
//     typed username into the Firebase email before signing in.
//
// Accounts are created from the admin's browser through a second Firebase app
// instance, so the admin stays signed in. A browser cannot change or delete
// someone else's Firebase account, so a password change makes a fresh account
// and retires the old one (its records are removed, so it has no access; it can
// be deleted later in Firebase Console -> Authentication).
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  setPersistence,
  signOut,
} from "firebase/auth";
import { doc, getDoc, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { BillCreator } from "@/types";

const LOGIN_DOMAIN = "zaikowholesale.app";
const CREATORS = "creators";
const STAFF_LOGINS = "staffLogins";
const SECONDARY_APP = "staff-account-admin";

export const ADMIN_USERNAME = "ZAIKOENTER";
export const MIN_PASSWORD_LENGTH = 6;

export type StaffType = "Creator" | "Employee" | "CA" | "Expo";

export interface StaffInput {
  name: string;
  type: StaffType;
  expoId?: string;
  permissions: string[];
}

/** Key used for staffLogins/{key}: the username as typed, case-insensitive. */
export const usernameKey = (name: string) =>
  name.trim().replace(/\s+/g, " ").toLowerCase();

/** Returns an error message, or null when the username is usable. */
export const validateUsername = (name: string): string | null => {
  const trimmed = name.trim();
  if (trimmed.length < 2) return "Name must be at least 2 characters";
  if (trimmed.length > 40) return "Name must be at most 40 characters";
  if (!/^[A-Za-z0-9 ._-]+$/.test(trimmed))
    return "Use only letters, numbers, spaces, dot, dash or underscore";
  if (trimmed.includes("@")) return "Name cannot contain @";
  if (usernameKey(trimmed) === ADMIN_USERNAME.toLowerCase() || usernameKey(trimmed) === "admin")
    return "This name is reserved for the admin";
  return null;
};

const makeStaffEmail = (name: string) => {
  const slug =
    usernameKey(name).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") ||
    "staff";
  const rand = Array.from(crypto.getRandomValues(new Uint8Array(4)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `staff.${slug}.${rand}@${LOGIN_DOMAIN}`;
};

const friendlyAuthError = (error: unknown): Error => {
  const code = (error as { code?: string })?.code || "";
  if (code === "auth/weak-password")
    return new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  if (code === "auth/network-request-failed")
    return new Error("Network error, please check the connection");
  if (code === "auth/too-many-requests")
    return new Error("Too many attempts, please wait a minute and try again");
  return new Error("Could not create the login. Please try again.");
};

/** Creates a Firebase Auth account without signing the admin out. */
const createAuthAccount = async (email: string, password: string) => {
  const secondary =
    getApps().find((a) => a.name === SECONDARY_APP) ||
    initializeApp(getApp().options, SECONDARY_APP);
  const secondaryAuth = getAuth(secondary);
  await setPersistence(secondaryAuth, inMemoryPersistence);
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    return cred.user.uid;
  } catch (error) {
    throw friendlyAuthError(error);
  } finally {
    await signOut(secondaryAuth).catch(() => undefined);
  }
};

const isUsernameTaken = async (name: string, exceptUid?: string) => {
  const snap = await getDoc(doc(db, STAFF_LOGINS, usernameKey(name)));
  return snap.exists() && snap.data().uid !== exceptUid;
};

const profileFields = (input: StaffInput) => ({
  name: input.name.trim(),
  username: usernameKey(input.name),
  type: input.type,
  expoId: input.type === "Expo" && input.expoId ? input.expoId.trim() : null,
  permissions: input.permissions,
});

/** Creates the Firebase login plus the staff records. Returns the new staff. */
export const createStaff = async (
  input: StaffInput,
  password: string,
): Promise<BillCreator> => {
  const nameError = validateUsername(input.name);
  if (nameError) throw new Error(nameError);
  if (password.length < MIN_PASSWORD_LENGTH)
    throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  if (await isUsernameTaken(input.name))
    throw new Error("A staff member with this name already exists");

  const email = makeStaffEmail(input.name);
  const uid = await createAuthAccount(email, password);

  const record = {
    id: uid,
    ...profileFields(input),
    email,
    active: true,
    userId: "default",
    createdAt: new Date().toISOString(),
  };
  const batch = writeBatch(db);
  batch.set(doc(db, CREATORS, uid), record);
  batch.set(doc(db, STAFF_LOGINS, record.username), { email, uid });
  await batch.commit();
  return record as unknown as BillCreator;
};

/**
 * Updates name / type / permissions. A non-empty newPassword gives the staff
 * member a fresh Firebase login (the old one stops working immediately).
 */
export const updateStaff = async (
  existing: BillCreator,
  input: StaffInput,
  newPassword?: string,
): Promise<BillCreator> => {
  const nameError = validateUsername(input.name);
  if (nameError) throw new Error(nameError);
  if (await isUsernameTaken(input.name, existing.id))
    throw new Error("A staff member with this name already exists");

  const oldKey = usernameKey(existing.name);
  const fields = profileFields(input);
  const batch = writeBatch(db);

  if (newPassword) {
    if (newPassword.length < MIN_PASSWORD_LENGTH)
      throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    const email = makeStaffEmail(input.name);
    const uid = await createAuthAccount(email, newPassword);
    const record = {
      ...existing,
      ...fields,
      id: uid,
      email,
      active: true,
      userId: "default",
      password: null,
      replacedLoginOf: existing.id,
    };
    batch.set(doc(db, CREATORS, uid), record);
    batch.delete(doc(db, CREATORS, existing.id));
    if (oldKey !== fields.username) batch.delete(doc(db, STAFF_LOGINS, oldKey));
    batch.set(doc(db, STAFF_LOGINS, fields.username), { email, uid });
    await batch.commit();
    return record as unknown as BillCreator;
  }

  const email = (existing as BillCreator & { email?: string }).email;
  if (!email)
    throw new Error("This staff member has no login yet. Enter a password to create one.");
  batch.set(doc(db, CREATORS, existing.id), { ...fields, password: null }, { merge: true });
  if (oldKey !== fields.username) {
    batch.delete(doc(db, STAFF_LOGINS, oldKey));
    batch.set(doc(db, STAFF_LOGINS, fields.username), { email, uid: existing.id });
  }
  await batch.commit();
  return { ...existing, ...fields } as unknown as BillCreator;
};

/** Removes the staff records; their login stops working immediately. */
export const deleteStaff = async (existing: BillCreator) => {
  const batch = writeBatch(db);
  batch.delete(doc(db, CREATORS, existing.id));
  const key = usernameKey(existing.name);
  const login = await getDoc(doc(db, STAFF_LOGINS, key));
  if (login.exists() && login.data().uid === existing.id)
    batch.delete(doc(db, STAFF_LOGINS, key));
  await batch.commit();
};

/** Login page: typed staff username -> Firebase email (null if unknown). */
export const lookupStaffEmail = async (username: string): Promise<string | null> => {
  const key = usernameKey(username);
  if (!key || key.includes("/")) return null;
  try {
    const snap = await getDoc(doc(db, STAFF_LOGINS, key));
    return snap.exists() ? (snap.data().email as string) : null;
  } catch {
    return null;
  }
};

/** The signed-in staff member's record, if it exists and is active. */
export const getActiveStaffRecord = async (
  uid: string,
): Promise<(BillCreator & { active?: boolean }) | null> => {
  try {
    const snap = await getDoc(doc(db, CREATORS, uid));
    if (!snap.exists()) return null;
    const data = snap.data() as BillCreator & { active?: boolean };
    return data.active === true ? { ...data, id: snap.id } : null;
  } catch {
    return null;
  }
};
