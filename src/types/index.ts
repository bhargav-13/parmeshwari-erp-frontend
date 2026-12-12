export type Floor = 'GROUND_FLOOR' | 'FIRST_FLOOR';

// Authentication Types
export interface SignInRequest {
  username: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
}

export interface ErrorResponse {
  message: string;
  code: string;
  detail?: Record<string, any>;
}

// User Types
export const UserGroup = {
  Admin: 'Admin',
  Owner: 'Owner',
  GroundFloor: 'Ground Floor',
  FirstFloor: 'First Floor',
} as const;

export type UserGroup = typeof UserGroup[keyof typeof UserGroup];

export interface User {
  id: number;
  email: string;
  userGroup: UserGroup;
  enabled: boolean;
}

export interface UserRegistrationRequest {
  email: string;
  password: string;
  userGroup: UserGroup;
}

export interface UpdateUserGroupRequest {
  userGroup: UserGroup;
}

// Pagination Types
export interface PaginatedResult<T> {
  data: T[];
  empty: boolean;
  last: boolean;
  first: boolean;
  totalPages: number;
  totalElements: number;
  size: number;
}

// Subcontracting Types
export const SubcontractingStatus = {
  IN_PROCESS: 'IN_PROCESS',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
} as const;

export type SubcontractingStatus = typeof SubcontractingStatus[keyof typeof SubcontractingStatus];

export const Unit = {
  KG: 'KG',
  PC: 'PC',
} as const;

export type Unit = typeof Unit[keyof typeof Unit];

export const PackagingType = {
  BAG: 'BAG',
  FOAM: 'FOAM',
  PETI: 'PETI',
  PETI_WITH_THELI: 'PETI_WITH_THELI',
  BOX: 'BOX',
  DRUM: 'DRUM',
} as const;

export type PackagingType = typeof PackagingType[keyof typeof PackagingType];

export interface PackagingDetail {
  packagingType: PackagingType;
  packagingWeight: number; // Weight per packaging unit in KG
  packagingCount: number; // Number of packaging units
}

export const ReturnType = {
  MAAL: 'MAAL',
  CHHOL: 'CHHOL',
  TAYAR_MAAL: 'TAYAR_MAAL',
} as const;

export type ReturnType = typeof ReturnType[keyof typeof ReturnType];

// Contractor and SubItem Types
export interface Contractor {
  contractorId: number;
  name: string;
}

export interface SubItem {
  subItemId: number;
  name: string;
}

export interface SubOrderRequest {
  contractorId: number;
  itemId: number;
  orderDate: string; // ISO date format
  sentStock: number;
  jobWorkPay: number;
  price: number;
  unit: Unit;
  remark?: string;
}

export interface SubReturnRequest {
  returnDate: string; // ISO date format
  returnStock: number; // Gross return stock
  packagings: PackagingDetail[];
  rejectionStock?: number | null; // Rejected kg, deducted from net with the packaging
  returnRemark?: string | null;
}

export interface SubReturn {
  returnId?: number;
  returnItemName: string;
  returnDate: string;
  returnStock: number;
  packagings?: PackagingDetail[];
  returnType: ReturnType;
  returnRemark?: string | null;
  rejectionStock?: number | null;
  /** Changes made to this return's rejection kg, oldest first */
  rejectionEdits?: SubRejectionEdit[];
  netReturnStock?: number;
}

/** One change of a rejection's kg */
export interface SubRejectionEdit {
  kgBefore: number;
  kgAfter: number;
  changedAt?: string | null; // India time, yyyy-MM-ddTHH:mm:ss
  changedBy?: string | null;
}

/** A dated rejection of a job work that is not part of a return */
export interface SubRejectionEntry {
  rejectionId: number;
  rejectionDate: string;
  rejectionStock: number;
  remark?: string | null;
  rejectionEdits?: SubRejectionEdit[];
}

export interface SubRejectionEntryRequest {
  rejectionDate: string;
  rejectionStock: number;
  remark?: string | null;
}

/** One line of a job work's rejection history */
export interface SubRejectionHistory {
  id: number;
  source: 'RETURN' | 'ENTRY' | 'RATE';
  refId?: number | null;
  action: 'ADDED' | 'EDITED' | 'DELETED';
  entryDate?: string | null;
  kgBefore?: number | null;
  kgAfter?: number | null;
  rateBefore?: number | null;
  rateAfter?: number | null;
  note?: string | null;
  changedBy?: string | null;
  changedAt?: string | null;
}

export interface SubSendRequest {
  sendDate: string;
  sentStock: number;
  price: number;
  jobWorkPay: number;
  remark?: string | null;
}

// One batch of stock sent to a job work (a job work can be sent to in several batches)
export interface SubSend {
  sendId?: number;
  sendDate: string;
  sentStock: number;
  price: number;
  jobWorkPay: number;
  remark?: string | null;
}

export interface Subcontracting {
  subcontractingId: number;
  contractor: Contractor;
  item: SubItem;
  orderDate: string;
  sentStock: number;
  jobWorkPay: number;
  price: number;
  subSends?: SubSend[];
  subReturns?: SubReturn[];
  totalReturnStock?: number;
  totalNetReturnStock?: number;
  usedStock?: number;
  totalAmount?: number;
  unit: Unit;
  status: SubcontractingStatus;
  remark?: string;
  cromeCount?: number;
  availableStockForCrome?: number;
  canCreateCrome?: boolean;
  returnsRejectionStock?: number; // sum of the rejection on the returns
  entriesRejectionStock?: number; // sum of the dated rejections
  subRejections?: SubRejectionEntry[]; // dated rejections that are not part of a return
  rejectionStock?: number; // total kg: the returns' rejection + the dated rejections
  rejectionStockManual?: boolean; // the job work has dated rejections
  rejectionPrice?: number; // rate in effect: set by hand, else the market price
  rejectionPriceManual?: boolean;
  rejectionAmount?: number; // kg x rate, deducted from the job pay
}

// null puts the rate back to the market price
export interface SubRejectionRequest {
  rejectionPrice: number | null;
}

export interface SubcontractingStats {
  totalOrders: number;
  inProgress: number;
  completed: number;
  totalBilledAmount: number;
}

// Inventory Types
export const InventoryStatus = {
  IN_STOCK: 'IN_STOCK',
  LOW_STOCK: 'LOW_STOCK',
} as const;

export type InventoryStatus = typeof InventoryStatus[keyof typeof InventoryStatus];

export const InventoryFloor = {
  GROUND_FLOOR: 'GROUND_FLOOR',
  FIRST_FLOOR: 'FIRST_FLOOR',
} as const;

export type InventoryFloor = typeof InventoryFloor[keyof typeof InventoryFloor];

export const QuantityUnit = {
  KG: 'KG',
  GM: 'GM',
  PCS: 'PCS',
} as const;

export type QuantityUnit = typeof QuantityUnit[keyof typeof QuantityUnit];

export interface Product {
  productId: number;
  productName: string;
  floor?: Floor;
}

export interface ProductRequest {
  productName: string;
  floor?: Floor;
}

export interface Category {
  categoryId: number;
  categoryName: string;
}

export interface CategoryRequest {
  categoryName: string;
}

export interface StockItemImage {
  imageId?: number;
  imageName: string;
  imageLocation: string;
  publicId?: string;
  format?: string;
  width?: number;
  height?: number;
}

export interface StockItem {
  stockItemId: number;
  product: Product;
  category: Category;
  quantityInKg: number;
  quantityInPc: number;
  weightPerPc: number;
  pricePerKg: number;
  totalPrice: number;
  quantityUnit: QuantityUnit;
  status: InventoryStatus;
  inventoryFloor?: InventoryFloor;
  lowStockAlert: number;
  images?: StockItemImage[];
}

export interface StockItemRequest {
  productId: number;
  categoryId: number;
  quantityInKg: number;
  quantityInPc: number;
  weightPerPc: number;
  pricePerKg: number;
  quantityUnit: QuantityUnit;
  inventoryFloor?: InventoryFloor;
  lowStockAlert: number;
  images?: StockItemImage[];
}

export interface StockItemStatusRequest {
  status: InventoryStatus;
}

export interface RawItem {
  rawItemId: number;
  product: Product;
  quantityInKg: number;
  status: InventoryStatus;
  lowStockAlert: number;
  lastUpdatedAt: string;
}

export interface RawItemRequest {
  productId: number;
  quantityInKg: number;
  lowStockAlert: number;
}

export interface RawItemStatusRequest {
  status: InventoryStatus;
}

// Order Management Types
export const OrderStatus = {
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
  DISPATCHED: 'DISPATCHED',
  REVOKED: 'REVOKED',
} as const;

export type OrderStatus = typeof OrderStatus[keyof typeof OrderStatus];

export const OrderFloor = {
  GROUND_FLOOR: 'GROUND_FLOOR',
  FIRST_FLOOR: 'FIRST_FLOOR',
} as const;

export type OrderFloor = typeof OrderFloor[keyof typeof OrderFloor];

export type OrderQuantityUnit = 'kg' | 'pc';

export interface OrderProductRequest {
  itemId: number;
  productName?: string;
  quantityUnit?: OrderQuantityUnit;
  quantityKg?: number;
  quantityPc?: number;
  marketRate: number;
  rateDifference: number;
  totalAmount: number;
  /** Quantity the party rejected, in the line's unit (Kg or Pc) */
  rejectedQuantity?: number | null;
  /** Rejected quantity at the line's rate */
  rejectionAmount?: number | null;
}

export interface DispatchItem {
  itemId: number;
  quantityKg?: number;
  quantityPc?: number;
}

export interface DispatchRequest {
  /** yyyy-mm-dd; the backend uses today when left out */
  dispatchDate?: string;
  items: DispatchItem[];
}

//orderrequest
export interface OrderRequest {
  partyId: number;
  /** Challan number typed in by hand */
  challanNumber?: string | null;
  customerName?: string;
  customerMobileNo?: string | null;
  customerEmail?: string | null;
  orderDate: string;
  expectedDeliveryDate: string;
  paymentDate?: string | null;
  totalItems?: number | null;
  orderFloor?: OrderFloor;
  offlineBillPercent: number;
  offlineTotal?: number | null;
  officialBillAmount: number;
  gst: number;
  transport?: number | null;
  note?: string | null;
  grandTotal: number;
  productsTotal: number;
  /** Sum of the lines' rejection, taken off the offline total */
  rejectionTotal?: number | null;
  products: OrderProductRequest[];
}

export interface OrderProduct {
  id: number;
  itemId: number;
  productName: string;
  quantityUnit?: OrderQuantityUnit;
  quantityKg?: number;
  quantityPc?: number;
  marketRate: number;
  rateDifference: number;
  totalAmount: number;
  rejectedQuantity?: number | null;
  rejectionAmount?: number | null;
}

export interface OrderParty {
  id: number;
  name: string;
  officialAmount?: number;
  offlineAmount?: number;
}

export interface Order extends Omit<OrderRequest, 'products' | 'customerName'> {
  id: number;
  party?: OrderParty;
  customerName?: string; // kept for backwards compat with old data
  orderStatus: OrderStatus;
  orderFloor?: OrderFloor;
  dispatchDate?: string | null;
  products: OrderProduct[];
}

export interface OrderStats {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalAmount: number;
}

// Invoice Types
export const InvoiceStatus = {
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
} as const;

export type InvoiceStatus = typeof InvoiceStatus[keyof typeof InvoiceStatus];

export const InvoiceFloor = {
  GROUND_FLOOR: 'GROUND_FLOOR',
  FIRST_FLOOR: 'FIRST_FLOOR',
} as const;

export type InvoiceFloor = typeof InvoiceFloor[keyof typeof InvoiceFloor];

export interface Invoice {
  id: number;
  order: Order;
  invoiceStatus: InvoiceStatus;
  floorEnum: InvoiceFloor;
}

export interface InvoiceStats {
  totalOfficialBill: number;
  totalOfflineBill: number;
  totalBilledAmount: number;
}

// Payment Reminder Types
export const PaymentStatus = {
  OVERDUE: 'OVERDUE',
  DUE_SOON: 'DUE_SOON',
  UPCOMING: 'UPCOMING',
} as const;

export type PaymentStatus = typeof PaymentStatus[keyof typeof PaymentStatus];

export const PaymentFloor = {
  GROUND_FLOOR: 'GROUND_FLOOR',
  FIRST_FLOOR: 'FIRST_FLOOR',
} as const;

export type PaymentFloor = typeof PaymentFloor[keyof typeof PaymentFloor];

export interface Payment {
  id: number;
  orderId: number;
  partyId?: number;
  customerName?: string; // May be included by backend
  receivedAmount: number | null;
  lastReceivedDate: string | null;
  newReceivedAmount?: number | null;
  newReceivedDate?: string | null;
  totalAmount: number | null;
  lastReminder: string | null;
  dueDate: string;
  paymentStatus: PaymentStatus;
  floor: PaymentFloor;
  mode?: BillingType;
}

export interface PaymentReceiveRequest {
  newReceivedAmount: number;
  newReceivedDate: string;
}

export interface PaymentStats {
  overduePayments: number;
  overdueAmount: number;
  dueSoonCount: number;
  totalOutstanding: number;
}

// Billing Type
export const BillingType = {
  OFFICIAL: 'OFFICIAL',
  OFFLINE: 'OFFLINE',
} as const;

export type BillingType = typeof BillingType[keyof typeof BillingType];

// Subcontract Types (for Subcontractors list/view)
export interface SubcontractingBySubcontractInfo {
  contractorName: string;
  lastUpdatedAt: string;
  itemName: string;
}

export interface SubcontractingBySubcontract {
  orderDate: string;
  price: number;
  jobWorkPay: number;
  itemName: string;
  sentStock: number;
  returnDate: string;
  returnItemName: string;
  returnStock: number;
  returnElement: number;
  packagingType: string | null; // all returns' packaging, totalled per type ("2 PETI, 9 FOAM")
  rejectionStock?: number | null;
  rejectionPrice?: number | null;
  rejectionAmount?: number | null; // already taken off totalJobPay
  usedStock: number;
  netWeight: number;
  totalJobPay: number;
  totalAmount: number;
}

export interface SubcontractingBySubcontractList {
  contractorName: string;
  subcontractList: SubcontractingBySubcontract[];
  totalPaidRs: number;
  totalJobPaidAmount?: number;
  totalSentStock: number;
  totalReturnStock: number;
  totalRejectionStock?: number;
  totalRejectionAmount?: number; // already taken off totalJobPaidAmount
  totalElements?: string | null;
  totalUsed: number;
  totalNetReturnStock?: number;
  /** Every lot sent in the date range, oldest first */
  sentEntries?: SubcontractSentEntry[];
  /** Every return made in the date range, oldest first */
  returnEntries?: SubcontractReturnEntry[];
}

export interface SubcontractSentEntry {
  date: string;
  orderId?: number;
  itemName: string;
  sentStock: number;
  price: number;
  jobWorkPay: number;
  value: number; // sentStock x price
  jobPay: number; // sentStock x jobWorkPay
  remark?: string | null;
}

export interface SubcontractReturnEntry {
  date: string;
  orderId?: number;
  itemName: string;
  grossStock: number;
  elements?: string | null; // this return's packaging ("2 PETI, 9 FOAM")
  rejectionStock: number;
  /** A dated rejection that is not a return: no stock, elements or net weight */
  rejectionOnly?: boolean;
  /** Changes made to this row's rejection kg, oldest first */
  rejectionEdits?: SubRejectionEdit[];
  netStock: number;
  remark?: string | null;
}

// Party Types
export interface Party {
  partyId: number;
  name: string;
  officialAmount: number;
  offlineAmount: number;
  /** Received so far against the party's orders; amount minus this is what is still due */
  officialReceived?: number;
  offlineReceived?: number;
  lastPaymentDate?: string | Date | null;
  floor?: Floor;
  whatsappNo?: string;
  city?: string;
}

export interface PartyRequest {
  name: string;
  officialAmount: number;
  offlineAmount: number;
  floor?: Floor;
  whatsappNo?: string;
  city?: string;
}

export interface OrderByParty {
  orderDate: string;
  officialInvoiceId: number;
  offlineInvoiceId: number;
  officialTotalAmount: number;
  offlineTotalAmount: number;
}

export interface OrderByPartyResponse {
  name: string;
  orders: OrderByParty[];
}

// Crome Types
export interface CromeRequest {
  subcontractingReturnId: number;
  partyId: number;
  cromeDate: string;
  sentStock: number;
  packagings: PackagingDetail[];
  cromeAmount?: number | null;
  remark?: string | null;
}

export interface CromeReturn {
  cromeReturnId: number;
  returnDate: string;
  returnStock: number;
  netReturnStock: number;
  packagings?: PackagingDetail[];
  rate: number;
  amount: number;
  returnRemark?: string | null;
}

export interface Crome {
  cromeId: number;
  subcontractingId: number;
  subcontractingReturnId?: number | null;
  contractorName: string;
  partyName: string;
  cromeDate: string;
  itemName: string;
  sentStock: number;
  grossWeight: number;
  unit: Unit;
  packagings?: PackagingDetail[];
  status: SubcontractingStatus;
  cromeAmount?: number | null;
  remark?: string | null;
  cromeReturn?: CromeReturn | null;
}

export interface SubcontractingCromeInfo {
  subcontractingId: number;
  contractorId: number;
  contractorName: string;
  itemId: number;
  itemName: string;
  orderDate: string;
  originalSentStock: number;
  returnedStock: number;
  returnPackagingType?: PackagingType;
  returnPackagingWeight?: number;
  returnPackagingCount?: number;
  netReturnedStock: number;
  stockAlreadyInCrome: number;
  availableStockForCrome: number;
  unit: Unit;
  price: number;
  jobWorkPay: number;
  status: SubcontractingStatus;
}

/** What deleting a job work / crome record will remove, including stock taken back out of inventory */
export interface DeleteImpactStockLine {
  itemName: string;
  floor?: string | null;
  quantityKg: number;
  quantityPc?: number;
  currentKg: number;
  sufficient: boolean;
}

export interface DeleteImpact {
  canDelete: boolean;
  blockReason?: string | null;
  cromeCount: number;
  cromeReturnCount: number;
  untrackedCromeReturnCount: number;
  stockReversals: DeleteImpactStockLine[];
}

export interface SubReturnCromeInfo {
  returnId: number;
  netReturnStock: number;
  stockAlreadyInCrome: number;
  availableStockForCrome: number;
}

export interface CromeReturnRequest {
  returnDate: string;
  returnStock: number;
  packagings: PackagingDetail[];
  rate: number;
  returnRemark?: string | null;
  addToInventory?: boolean;
  inventoryItemName?: string;
  inventoryFloor?: InventoryFloor;
  inventoryPricePerKg?: number;
  inventoryQuantityPc?: number;
}

// Casting Types
export interface CastingEntry {
  id?: number;
  date: string; // DD/MM/YYYY format for UI
  mell: number;
}

export interface CastingSale {
  id?: number;
  date: string; // DD/MM/YYYY format for UI
  brass: number | null;
  kadi: number | null;
  kadiRate: number | null;
  kadiAmount: number | null;
  lokhand: number | null;
  lokhandRate: number | null;
  lokhandAmount: number | null;
  totalAmount?: number;
}

// Forging Types
export const InwardWeightUnit = {
  CHHOL: 'CHHOL',
  KG: 'KG',
  TAIYAR_MAAL: 'TAIYAR MAAL',
  REJECTION: 'REJECTION',
} as const;
export type InwardWeightUnit = typeof InwardWeightUnit[keyof typeof InwardWeightUnit];

export const OutwardWeightUnit = {
  WIRE: 'WIRE',
} as const;
export type OutwardWeightUnit = typeof OutwardWeightUnit[keyof typeof OutwardWeightUnit];

// Keep WeightUnit as union for backward compat
export type WeightUnit = InwardWeightUnit | OutwardWeightUnit;

export interface ForgingParty {
  partyId: number;
  partyName: string;
}

export interface ForgingInwardItem {
  id?: number;
  inwardId?: number;
  name: string;
  pricePerKg?: number;
  lowStockAlert?: number;
  quantityInPc?: number;
  weightPerPc?: number;
}

export interface ForgingInward {
  id?: number;
  partyId?: number;
  partyName: string; // resolved from party object for display
  party?: ForgingParty;
  challanNo: string;
  date: string; // DD/MM/YYYY format for UI
  weight: number;
  weightUnit: InwardWeightUnit;
  image?: string;
  item?: ForgingInwardItem | null;
}

export interface ForgingOutward {
  id?: number;
  partyId?: number;
  partyName: string; // resolved from party object for display
  party?: ForgingParty;
  challanNo: string;
  date: string; // DD/MM/YYYY format for UI
  weight: number;
  weightUnit: OutwardWeightUnit;
  image?: string;
}

// Electric Types
export interface ElectricOutward {
  id: number;
  date: string;             // DD/MM/YYYY format for UI
  challanNo: string;
  weight: number;           // in kg
  perKgWeight: number;
  unit: number;             // units consumed
  unitRate: number;
  totalUnitAmount: number;  // computed by server
  totalWeightAmount: number; // computed by server
  totalAmount: number;       // computed by server
}

export interface ElectricCredit {
  id: number;
  date: string;             // DD/MM/YYYY format for UI
  challanNo: string;
  rate: number;
}

// Purchase Party Types
export interface PurchaseParty {
  id: number;
  name: string;
  officialAmount: number;
  offlineAmount: number;
  floor?: Floor;
  whatsappNo?: string;
  city?: string;
}

export interface PurchasePartyRequest {
  name: string;
  officialAmount?: number;
  offlineAmount?: number;
  floor?: Floor;
  whatsappNo?: string;
  city?: string;
}

// Rejection Types
export const RejectionReturnType = {
  CASH: 'CASH',
  MAAL: 'MAAL',
} as const;

export type RejectionReturnType = typeof RejectionReturnType[keyof typeof RejectionReturnType];

/** Which party master a rejection party comes from */
export type RejectionPartyType = 'PURCHASE' | 'SALES';

export interface RejectionRequest {
  partyId: number;
  partyType: RejectionPartyType;
  date: string;
  weight: number;
  returnType: RejectionReturnType;
  amount?: number;
  stockItemId?: number;
  returnQty?: number;
}

export interface RejectionResponse {
  rejectionId: number;
  party: PurchaseParty;
  partyType?: RejectionPartyType;
  date: string;
  weight: number;
  returnType: RejectionReturnType;
  amount?: number;
  stockItem?: StockItem;
  returnQty?: number;
  /** Set when the rejection came from a sales order; it is changed on the order */
  orderId?: number;
}

export interface PaginatedResultRejection {
  data: RejectionResponse[];
  empty: boolean;
  last: boolean;
  first: boolean;
  totalPages: number;
  totalElements: number;
  size: number;
}

// Purchase Types
export const PurchaseInventoryType = {
  RAW_MATERIAL: 'RAW_MATERIAL',
  GROUND_FLOOR: 'GROUND_FLOOR',
  FIRST_FLOOR: 'FIRST_FLOOR',
} as const;

export type PurchaseInventoryType = typeof PurchaseInventoryType[keyof typeof PurchaseInventoryType];

export const InventoryExistStatus = {
  CREATED: 'CREATED',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
} as const;

export type InventoryExistStatus = typeof InventoryExistStatus[keyof typeof InventoryExistStatus];

export interface PurchaseRequest {
  chNo: string;
  /** yyyy-mm-dd; the server uses today when it is missing */
  purchaseDate?: string;
  partyId: number;
  productId: number;
  qty: number;
  rate: number;
  amountDeposited: number;
  inventoryType: PurchaseInventoryType;
  lowStockAlert: number;
  categoryId?: number;
  quantityInPc?: number;
  weightPerPc?: number;
  quantityUnit?: QuantityUnit;
}

export interface PurchaseResponse {
  purchaseId: number;
  chNo: string;
  purchaseDate?: string | Date | null;
  partyId: number;
  product: Product;
  qty: number;
  rate: number;
  total: number;
  amountDeposited: number;
  inventoryType: PurchaseInventoryType;
  inventoryStatus: InventoryExistStatus;
  rawInventory?: RawItem;
  stockInventory?: StockItem;
}

// Legacy aliases kept for any other references
export type ElectricOutwardEntry = ElectricOutward;
export type ElectricCreditEntry = ElectricCredit;

// Party Ledger Types
export interface PaymentSide {
  totalAmount: number;
  receivedAmount: number;
  receivedDate: string | null;
  dueAmount: number;
}

export interface PaymentSummary {
  official: PaymentSide;
  offline: PaymentSide;
}

export interface BillSummary {
  billPercentage: number;
  gstAmount: number;
  amountWithoutGst: number;
  billTotalAmount: number;
}

export interface PartyLedgerProduct {
  id: number;
  productName: string;
  quantityKg?: number;
  quantityPc?: number;
  marketRate: number;
  rateDifference: number;
  totalAmount: number;
  rejectedQuantity?: number | null;
  rejectionAmount?: number | null;
}

export interface PartyLedgerOrder {
  orderId: number;
  orderDate: string;
  officialGrandTotal: number;
  offlineGrandTotal: number;
  billSummary: BillSummary;
  products: PartyLedgerProduct[];
  paymentSummary: PaymentSummary;
}

export interface PartyLedgerResponse {
  partyId: number;
  partyName: string;
  totalOfficialAmount: number;
  totalOfflineAmount: number;
  totalReceivedAmount: number;
  totalRemainingAmount: number;
  orders: PartyLedgerOrder[];
}

// Cashflow Types
export interface CashflowParty {
  id: number;
  name: string;
}

export interface CashflowPaymentType {
  id: number;
  name: string;
}

export interface CashflowEntry {
  id: number;
  date: string;
  amount: number;
  party?: CashflowParty | null;
  paymentType?: CashflowPaymentType | null;
  note?: string;
  carryForward?: boolean;
}

export interface CashflowEntryRequest {
  date: string; // yyyy-MM-dd
  amount: number;
  partyId?: number;
  paymentTypeId?: number;
  note?: string;
}

export interface CashflowPaymentTypeSummary {
  paymentTypeId: number;
  paymentTypeName: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
}

export interface CashflowDailySummary {
  date: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  dayClosed: boolean;
  carryForwardAmount: number;
  carryForwardType: string | null; // 'INCOME' | 'EXPENSE' | null
  incomes: CashflowEntry[];
  expenses: CashflowEntry[];
  paymentTypeSummary?: CashflowPaymentTypeSummary[];
}

export interface CashflowCloseDayResponse {
  closedDate: string;
  nextDate: string;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
  carryForwardAmount: number;
  carryForwardType: string | null;
}

// Party accounts: opening balance, orders and every payment received
export interface AccountSide {
  /** Balance from before the ERP */
  opening: number;
  openingDue: number;
  /** Opening balance plus every order */
  billed: number;
  received: number;
  due: number;
}

export interface PartyAccountSummary {
  partyId: number;
  partyName: string;
  /** From the party master; WhatsApp reminders go here */
  whatsappNo?: string | null;
  partyFloor?: PaymentFloor | null;
  orderCount: number;
  official: AccountSide;
  offline: AccountSide;
  totalDue: number;
  /** Still due from before this month */
  aagluDue: number;
  /** Still due on this month's orders */
  chaluDue: number;
  lastPaymentDate?: string | null;
  lastPaymentAmount?: number | null;
}

export interface AccountOrderSide {
  total: number;
  received: number;
  due: number;
}

export interface AccountOrder {
  orderId: number;
  orderDate: string;
  /** Day of dispatch; the order date when none was recorded */
  dispatchDate?: string | null;
  floor?: PaymentFloor | null;
  official: AccountOrderSide;
  offline: AccountOrderSide;
  products: PartyLedgerProduct[];
}

export interface ReceiptAllocation {
  /** Empty for the opening balance */
  orderId?: number | null;
  orderDate?: string | null;
  amount: number;
}

export interface PaymentReceipt {
  id: number;
  partyId: number;
  mode: BillingType;
  amount: number;
  receivedDate: string;
  note?: string | null;
  floor?: PaymentFloor | null;
  recordedBy?: string | null;
  recordedAt?: string | null;
  allocations: ReceiptAllocation[];
}

export interface PartyAccount {
  summary: PartyAccountSummary;
  orders: AccountOrder[];
  receipts: PaymentReceipt[];
}

export interface PaymentReceiptRequest {
  mode: BillingType;
  amount: number;
  receivedDate: string;
  note?: string;
  floor?: PaymentFloor;
  /** Left out, the payment clears the oldest dues first */
  allocations?: ReceiptAllocation[];
}
