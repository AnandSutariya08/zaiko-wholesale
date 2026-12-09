export interface Expo {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  location?: string;
  status: "active" | "completed" | "upcoming";
  initialStocks: Record<string, number>; // productId -> quantity
  remainingStocks: Record<string, number>; // productId -> quantity
  soldStocks: Record<string, number>; // productId -> quantity
  expenses: number;
  receivableAmount: number;
  receivedAmount: number;
  totalSales: number;
  createdAt: string;
}

export type UserRole = "Admin" | "Employee" | "CA" | "Expo";

export interface BillCreator {
  id: string;
  name: string;
  role: UserRole;
  password?: string;
  type?: "Creator" | "Employee" | "CA" | "Expo"; // Added types
  expoId?: string; // For segmented views
  permissions?: string[]; // Array of paths or keys they can access
  createdAt: string;
  email?: string; // Firebase Auth login email (generated, see staffAccounts.ts)
  username?: string; // Lowercased login username
  active?: boolean; // Staff can sign in only while true
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  branchAndIFSC: string;
  upiId?: string;
  isDefault?: boolean;
}

export interface CompanyProfile {
  id: string;
  name: string;
  address: string;
  gstin: string;
  state: string;
  stateCode: string;
  phone: string;
  email: string;
  logo?: string;
  signature?: string;
  upiId?: string; // Legacy: UPI ID for "Scan & Pay" QR on bills (e.g., name@bank)
  defaultUnit?: string; // Default unit for new products
  unitOptions?: string[]; // Allowed product units
  bankDetails?: {
    accountHolder: string;
    bankName: string;
    accountNumber: string;
    branchAndIFSC: string;
  };
  themeColor: string;
  gstEnabled: boolean; // GST on/off toggle
  defaultNote?: string; // Default note for bills
  commissionSettings?: {
    defaultCommissionRate: number; // Default commission percentage
    commissionType: "percentage" | "fixed"; // Commission calculation type
    fixedCommissionAmount?: number; // Fixed commission amount (if type is fixed)
  };
  expenseCategories?: string[]; // Custom expense categories
  billCreators?: string[]; // Names of people who can create bills (legacy)
}

export interface Client {
  id: string;
  name: string;
  billingAddress: string;
  shippingAddress?: string;
  gstin: string;
  state: string;
  stateCode: string;
  phone?: string;
  email?: string;
  createdAt: string;
}

export interface Vendor {
  id: string;
  name: string;
  address: string;
  gstin: string;
  phone: string;
  email: string;
  createdAt: string;
}

export interface Product {
  whereToBuy: string;
  vendorId?: string; // Link to Vendor
  variantKey?: string; // Mobile variant identity: name/model/storage/color/itemNo
  trackingType?: "serialized" | "standard"; // serialized = IMEI based, standard = quantity based
  itemNo?: string;
  brand?: string;
  model?: string;
  imeiNumber?: string;
  storage?: string;
  color?: string;
  weight: number;
  weightUnit?: string;
  id: string;
  name: string;
  hsnCode: string;
  barcode?: string; // Added barcode field
  gstRate: number;
  unit: string;
  price: number; // Selling price (legacy support)
  purchasePrice: number; // Cost price from purchase
  sellingPrice: number; // Selling price for bills
  stock: number;
  expoStocks?: Record<string, number>; // Expo-wise stock levels: { [expoId]: quantity }
  createdAt: string;
  absorbedLoss?: number;
  imageUrl?: string;
}

export interface BillItem {
  productId: string;
  inventoryUnitId?: string; // IMEI unit reference for serialized devices
  productName: string;
  itemNo?: string;
  model?: string;
  imeiNumber?: string;
  storage?: string;
  color?: string;
  vendorId?: string;
  vendorName?: string;
  purchasePrice?: number;
  costAtSale?: number; // Frozen landed cost snapshot for historical profit calculations
  hsnCode: string;
  gstRate: number;
  quantity: number;
  unit: string;
  ratePerUnit: number;
  amount: number;
  cgst: number;
  sgst: number;
  igst: number;
}

export type PaymentMethod = "Cash" | "Bank Transfer" | "UPI" | "Cheque" | "Other";

export interface PaymentTransaction {
  id: string;
  amount: number;
  method: PaymentMethod;
  date: string;
  note?: string;
}

export interface Bill {
  id: string;
  billNumber: string;
  date: string;
  clientId: string;
  client: Client;
  items: BillItem[];
  subtotal: number;
  totalTax: number;
  discount?: number;
  discountType?: "amount" | "percentage";
  otherCharges?: number;
  expenses?: number;
  roundOff: number;
  total: number;
  createdBy?: string;
  expoId?: string; // Track which expo this bill belongs to
  paymentTerms: number;
  dueDate: string;
  paymentStatus: "paid" | "pending" | "overdue" | "overpaid";
  paidAmount: number;
  paymentType?: PaymentMethod; // For legacy support/display
  payments: PaymentTransaction[]; // Required field for multiple payments
  returns?: BillReturn[]; // Optional sales return records attached to this bill
  gstType: "igst" | "cgst_sgst";
  notes?: string;
  returnComment?: string;
  deliveryNote?: string;
  modeOfPayment?: string;
  placeOfSupply?: string;
  createdAt: string;
  updatedAt: string;
  originalItems?: BillItem[];
  bankAccountId?: string;
  bankAccount?: BankAccount;

  // International Bill Fields
  billType?: "domestic" | "international"; // Bill type selection
  internationalDetails?: {
    preCarriageBy?: string; // Pre-Carriage By
    vesselsFlightNo?: string; // Vessels/Flight No.
    portOfDischarge?: string; // Port of Discharge
    placeOfReceiptByPreCarriage?: string; // Place Of Receipt By Pre-Carriage
    portOfLoading?: string; // Port of Loading
    finalDestination?: string; // Final Destination
    grossWeight?: number; // Gross Weight
    netWeight?: number; // Net Weight
    countryOfOrigin?: string; // Country Of Origin Of Goods
    countryOfFinalDestination?: string; // Country Of Final Destination
  };
}

export interface SampleBill {
  id: string;
  billNumber: string;
  date: string;
  clientId: string;
  client: Client;
  items: BillItem[];
  subtotal: number;
  totalTax: number;
  discount?: number;
  discountType?: "amount" | "percentage";
  otherCharges?: number;
  roundOff: number;
  total: number;
  createdBy?: string;
  paymentTerms: number;
  dueDate: string;
  paymentStatus: "paid" | "pending" | "overdue" | "overpaid";
  paidAmount: number;
  paymentType?: PaymentMethod; // For legacy support/display
  payments: PaymentTransaction[]; // Required field for multiple payments
  gstType: "igst" | "cgst_sgst";
  notes?: string;
  deliveryNote?: string;
  modeOfPayment?: string;
  placeOfSupply?: string;
  createdAt: string;
  updatedAt: string;
  bankAccountId?: string;
  bankAccount?: BankAccount;
  isSample: true; // Flag to identify sample bills
}

export interface EWayBillDetails {
  transporterName?: string;
  transporterId?: string;
  approxDistance?: number;
  modeOfTransport?: "Road" | "Rail" | "Air" | "Ship";
  vehicleNumber?: string;
  vehicleType?: "Regular" | "ODC";
  transDocNo?: string;
  transDocDate?: string;
}

export interface InventoryTransaction {
  id: string;
  productId: string;
  billId?: string; // Optional for manual stock additions
  billReturnId?: string;
  purchaseReturnId?: string;
  type: "sale" | "return" | "purchase" | "purchase_return";
  inventoryUnitId?: string;
  quantity: number;
  date: string;
  purchasePrice?: number;
  sellingPrice?: number;
  itemNo?: string;
  model?: string;
  imeiNumber?: string;
  storage?: string;
  color?: string;
  vendorId?: string;
  vendorName?: string;
  clientId?: string;
  clientName?: string;
  userId: string; // Purchase price for stock additions
}

export type InventoryUnitStatus =
  | "in_stock"
  | "reserved"
  | "sold"
  | "returned"
  | "deadstock"
  | "transferred"
  | "warranty_claim";

export interface InventoryUnit {
  id: string;
  userId: string;
  productId: string;
  productName: string;
  imeiNumber: string;
  imeiNormalized: string;
  serialNumber?: string;
  variantKey?: string;
  itemNo?: string;
  model?: string;
  storage?: string;
  color?: string;
  vendorId?: string;
  vendorName?: string;
  purchaseBillId?: string;
  purchasePrice?: number;
  sellingPrice?: number;
  status: InventoryUnitStatus;
  soldBillId?: string;
  soldAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// Return types
export interface ReturnItem {
  productId: string;
  productName: string;
  inventoryUnitId?: string;
  imeiNumber?: string;
  quantity: number;
  condition: "good" | "bad"; // good = back to inventory, bad = deadstock/loss
  returnReason?: string;
}

export interface BillReturn {
  id: string;
  billId: string;
  billNumber: string;
  clientName: string;
  items: ReturnItem[];
  totalReturnValue: number;
  returnMode?: "full_bill" | "item_wise" | "amount_only";
  refundPaidAmount?: number;
  refundNote?: string;
  returnDate: string;
  createdAt: string;
}

// Deadstock for damaged/bad returns
export interface DeadstockItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  costPrice: number; // This is the loss
  billReturnId: string;
  reason: string;
  createdAt: string;
}

// Expense types
export interface Expense {
  id: string;
  date: string;
  time: string;
  amount: number;
  description: string;
  category: string;
  paymentMethod: "Cash" | "Bank";
  bankAccountId?: string;
  expoId?: string; // Track which expo this expense belongs to
  createdAt: string;
}

export interface InventoryItemInput {
  description: string;
  hsnCode?: string;
  barcode?: string;
  vendorId?: string;
  itemNo?: string;
  model?: string;
  imeiNumber?: string;
  storage?: string;
  color?: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  gstRate?: number;
  productId?: string;
  isNewProduct?: boolean;
  conflictKey?: string;
}

export interface InventoryAddResult {
  added: number;
  updated: number;
  conflicts?: ProductConflict[];
}

export interface ProductConflict {
  item: InventoryItemInput;
  existingProducts?: Product[]; // Multiple potential matches
  conflictKey?: string;
  conflictType: "name-mismatch" | "potential-duplicate" | "new-item";
}


export interface PurchaseBillItem {
  description: string;
  itemNo?: string;
  model?: string;
  imeiNumber?: string;
  storage?: string;
  color?: string;
  hsnCode?: string;
  productId?: string;
  quantity: number;
  unit: string;
  rate: number;
  amount: number;
  gstRate?: number;
  gstAmount?: number;
  whereToBuy?: string; // Added to support item-level tracking
  weight?: number; // Added to support item-level tracking
  weightUnit?: string; // Added to support item-level tracking
  hasError?: boolean; // Flag for AI extraction errors
  errorMessage?: string; // Error message from AI
}

export interface AIExtractionError {
  field: string;
  message: string;
  severity: "warning" | "error";
  suggestion?: string;
}

export interface PurchaseReturnItem {
  productId?: string;
  inventoryUnitId?: string;
  imeiNumber?: string;
  description: string;
  productName: string; // Ensure this is present
  quantity: number;
  rate: number;
  amount: number;
  gstRate?: number;
  gstAmount?: number;
  condition: "good" | "bad"; // Ensure this is present
}

export interface PurchaseReturn {
  id: string;
  purchaseBillId: string;
  vendorName: string;
  billNumber?: string;
  items: PurchaseReturnItem[];
  totalReturnValue: number;
  returnDate: string;
  notes?: string;
  createdAt: string;
}

export interface PurchaseBill {
  id: string;
  purchaseMode?: "normal" | "advance";
  orderStatus?: "pending_delivery" | "received" | "cancelled";
  orderReceivedAt?: string;
  cancelledAt?: string;
  billImage: string; // Base64 or URL of uploaded bill image
  vendorId?: string; // Link to Vendor
  vendorName: string;
  vendorAddress?: string;
  vendorGstin?: string;
  billNumber?: string;
  billDate?: string;
  dueDate?: string; // Payment due date
  paymentTerms?: number; // Payment terms in days
  items: PurchaseBillItem[];
  returns?: PurchaseReturn[]; // Track returns
  subtotal: number;
  totalTax: number;
  total: number;
  paymentStatus: "paid" | "pending" | "overdue" | "overpaid" | "partial";
  paidAmount: number;
  payments: PaymentTransaction[];
  notes?: string;
  extractedRawText?: string; // Raw text from AI extraction
  extractionErrors?: AIExtractionError[]; // Errors detected during AI extraction
  itemsAddedToInventory?: boolean; // Track if items were added to inventory
  inventoryAddedAt?: string; // When items were added to inventory
  createdAt: string;
  updatedAt: string;
}

// File Management Types
export interface UploadedFile {
  id: string;
  name: string;
  originalName: string;
  type: string;
  size: number;
  downloadUrl: string;
  storagePath: string;
  uploadedAt: string;
  createdAt: string;
}

// Note Types
export interface Note {
  id: string;
  date: string; // Date in YYYY-MM-DD format
  content: string;
  isDone: boolean;
  createdAt: string;
  updatedAt: string;
}
