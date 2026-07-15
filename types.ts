export enum AppPhase {
  AUTH = 'AUTH',
  DASHBOARD = 'DASHBOARD',
  INTAKE = 'INTAKE',
  INSPECTION = 'INSPECTION',
  REPORT = 'REPORT',
}

export interface User {
  email: string;
  name: string;
}

export interface InspectionRecord {
  id: string;
  date: string; // ISO string
  businessName: string;
  score: number;
  status: 'Pass' | 'Fail' | 'Warning';
  location: string;
}

export enum BusinessType {
  RESTAURANT = 'Restaurant',
  CAFE = 'Café',
  FOOD_TRUCK = 'Food Truck',
  HOME_BAKERY = 'Home Bakery',
  GHOST_KITCHEN = 'Ghost Kitchen',
}

export interface BusinessInfo {
  name: string;
  type: BusinessType;
  location: string; // City, State
  capacity: string;
  specialConsiderations: string[]; // e.g., Alcohol, Outdoor Seating
}

export enum InspectionStatus {
  PENDING = 'PENDING',
  PASS = 'PASS',
  WARNING = 'WARNING',
  FAIL = 'FAIL',
  NEEDS_RETAKE = 'NEEDS_RETAKE',
  SKIPPED = 'SKIPPED',
}

export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
  label: string;
}

export interface AnalysisResult {
  status: InspectionStatus;
  feedback: string;
  regulationCitation?: string;
  recommendation?: string;
  detectedItems: string[];
  image?: string; // Base64
  box_2d?: BoundingBox[]; // Visual annotations [ymin, xmin, ymax, xmax] (0-1000 scale)
}

export interface InspectionStep {
  id: string;
  title: string;
  description: string;
  requiredContext: string; // Instruction for the user
  completed: boolean;
  result?: AnalysisResult;
  skipped?: boolean;
  skipReason?: string;
}

export interface InspectionPlan {
  steps: InspectionStep[];
}

export interface CostItem {
  item: string;
  estimatedCost: string;
}

export interface DetailedViolation {
  stepId: string; // To link back to the photo
  stepTitle: string;
  issue: string;
  severity: 'Critical' | 'Major' | 'Minor';
  regulationCitation: string;
  regulationText: string;
  explanation: string;
  fixCost: string;
}

export interface FinalReport {
  overallScore: number;
  summary: string;
  criticalViolations: number;
  majorViolations: number;
  minorViolations: number;
  totalEstimatedCost: string;
  costBreakdown: CostItem[];
  detailedViolations: DetailedViolation[];
  readinessScore: number; // 0-100
  actionItems: { priority: 'High' | 'Medium' | 'Low', task: string }[];
}