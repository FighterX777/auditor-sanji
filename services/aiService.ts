/**
 * aiService.ts
 * Single entry point for all AI calls.
 * Switch providers by changing AI_PROVIDER in config.ts.
 */
import {
  AI_PROVIDER,
  GEMINI_CONFIG,
  NVIDIA_CONFIG,
  REQUEST_CONFIG,
} from '../config';
import {
  BusinessInfo,
  InspectionPlan,
  AnalysisResult,
  InspectionStatus,
  FinalReport,
  BusinessType,
  InspectionStep,
} from '../types';

// ---- Core fetch wrapper ----

const callAI = async (
  messages: any[],
  temperature = REQUEST_CONFIG.defaultTemperature,
  timeout = REQUEST_CONFIG.planTimeout,
  vision = false
): Promise<string> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  const endpoint =
    AI_PROVIDER === 'nvidia' ? NVIDIA_CONFIG.endpoint : GEMINI_CONFIG.endpoint;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages,
        temperature,
        ...(AI_PROVIDER === 'nvidia' && { vision }),
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') throw new Error('Request timeout');
    throw error;
  }
};

// ---- Retry helper ----

const retryableRequest = async <T>(
  fn: () => Promise<T>,
  maxRetries = REQUEST_CONFIG.maxRetries,
  delay = REQUEST_CONFIG.retryDelay
): Promise<T> => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      if (i === maxRetries - 1) throw error;
      console.log(`Retry ${i + 1}/${maxRetries} after error:`, error.message);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw new Error('Max retries exceeded');
};

// ---- Fixed Standardized Checklists ----

const getStandardChecklistByType = (type: BusinessType): InspectionStep[] => {
  const baseSteps: InspectionStep[] = [
    { id: '1', title: 'Handwashing Sink - Hot Water', description: 'Verify hot water availability at handwash station.', requiredContext: 'Show the handwashing sink faucet with hot water running and visible steam.', completed: false },
    { id: '2', title: 'Handwashing Sink - Soap Dispenser', description: 'Check soap dispenser presence and fill level.', requiredContext: 'Show the soap dispenser mounted at the handwashing sink with visible soap level.', completed: false },
    { id: '3', title: 'Hand Drying Station', description: 'Verify hand drying materials available.', requiredContext: 'Show the paper towel dispenser or hand dryer at the handwashing station.', completed: false },
    { id: '4', title: 'Refrigerator Temperature Display', description: 'Check refrigeration temperature monitoring.', requiredContext: 'Show the thermometer or digital display inside your main refrigerator with temperature reading clearly visible.', completed: false },
    { id: '5', title: 'Freezer Temperature Display', description: 'Verify freezer temperature monitoring.', requiredContext: 'Show the thermometer or digital display inside your freezer with temperature reading clearly visible.', completed: false },
    { id: '6', title: 'Food Storage - Raw/Cooked Separation', description: 'Check proper separation of raw and ready-to-eat foods.', requiredContext: 'Show refrigerator shelving with raw meats stored below ready-to-eat items.', completed: false },
    { id: '7', title: 'Food Container Date Labels', description: 'Verify date labeling on prepared foods.', requiredContext: 'Show close-up of date labels on 2-3 prepared food containers with dates clearly readable.', completed: false },
    { id: '8', title: 'Food Storage Containers', description: 'Check proper food storage containers and covers.', requiredContext: 'Show food items stored in sealed, food-grade containers with lids.', completed: false },
  ];

  const sanitationSteps: InspectionStep[] = [
    { id: '9', title: 'Sanitizer Test Strips', description: 'Verify sanitizer concentration testing available.', requiredContext: 'Show sanitizer test strips container with expiration date visible.', completed: false },
    { id: '10', title: 'Three-Compartment Sink', description: 'Check dishwashing sink setup and labeling.', requiredContext: 'Show the three-compartment sink with visible labels (Wash, Rinse, Sanitize).', completed: false },
  ];

  const equipmentSteps: InspectionStep[] = [
    { id: '11', title: 'Cutting Boards Condition', description: 'Inspect cutting board surfaces for damage.', requiredContext: 'Show close-up of cutting boards surface with any grooves or wear visible.', completed: false },
    { id: '12', title: 'Food Contact Surfaces Cleanliness', description: 'Check cleanliness of food prep surfaces.', requiredContext: 'Show main food preparation counter or table surface.', completed: false },
  ];

  switch (type) {
    case BusinessType.RESTAURANT:
      return [...baseSteps, ...sanitationSteps, ...equipmentSteps];
    
    case BusinessType.CAFE:
      return [
        ...baseSteps,
        { id: '9', title: 'Coffee Equipment Cleaning', description: 'Check cleanliness of coffee brewing equipment.', requiredContext: 'Show espresso machine drip tray and brew group area.', completed: false },
        { id: '10', title: 'Milk Storage Temperature', description: 'Verify milk refrigeration temperature.', requiredContext: 'Show thermometer reading in refrigerator where milk is stored.', completed: false },
        { id: '11', title: 'Display Case Temperature', description: 'Check pastry/food display case temperature control.', requiredContext: 'Show display case thermometer with temperature reading visible.', completed: false },
        { id: '12', title: 'Ice Machine Cleanliness', description: 'Inspect ice machine interior condition.', requiredContext: 'Show inside of ice machine bin and ice scoop storage.', completed: false },
      ];
    
    case BusinessType.FOOD_TRUCK:
      return [
        baseSteps[0], baseSteps[1], baseSteps[2], // Handwashing
        baseSteps[3], baseSteps[6], baseSteps[7], // Refrigeration & storage
        { id: '7', title: 'Water Tank Fill Level', description: 'Check fresh water supply level.', requiredContext: 'Show fresh water tank gauge or level indicator.', completed: false },
        { id: '8', title: 'Waste Water Tank', description: 'Verify waste water tank not overfilled.', requiredContext: 'Show waste water tank level indicator or gauge.', completed: false },
        { id: '9', title: 'Fire Suppression System', description: 'Check fire suppression system inspection tag.', requiredContext: 'Show fire suppression system with current inspection tag visible.', completed: false },
        { id: '10', title: 'Food Holding Temperature', description: 'Verify hot holding equipment temperature.', requiredContext: 'Show thermometer probe in hot holding unit with temperature display.', completed: false },
      ];
    
    case BusinessType.HOME_BAKERY:
      return [
        baseSteps[0], baseSteps[1], baseSteps[2], // Handwashing
        baseSteps[3], baseSteps[7], // Refrigeration & containers
        { id: '6', title: 'Ingredient Storage Organization', description: 'Check dry ingredient storage and labeling.', requiredContext: 'Show dry ingredient containers with labels and dates visible.', completed: false },
        { id: '7', title: 'Mixing Equipment Cleanliness', description: 'Inspect mixer and attachment condition.', requiredContext: 'Show stand mixer bowl and attachments close-up.', completed: false },
        { id: '8', title: 'Baking Surface Sanitation', description: 'Check work surface cleanliness.', requiredContext: 'Show main baking/prep counter surface.', completed: false },
        { id: '9', title: 'Oven Thermometer Accuracy', description: 'Verify oven temperature monitoring.', requiredContext: 'Show oven thermometer or digital temperature display.', completed: false },
        { id: '10', title: 'Cooling Rack Storage', description: 'Check cooling rack cleanliness and storage.', requiredContext: 'Show cooling racks and their storage area.', completed: false },
      ];
    
    case BusinessType.GHOST_KITCHEN:
      return [
        ...baseSteps,
        { id: '9', title: 'Food Thermometer Calibration', description: 'Check food thermometer accuracy.', requiredContext: 'Show food thermometer in ice water test or calibration verification.', completed: false },
        { id: '10', title: 'Delivery Packaging Station', description: 'Inspect food packaging area organization.', requiredContext: 'Show packaging materials storage and assembly area.', completed: false },
        { id: '11', title: 'Hot Holding Equipment', description: 'Verify hot holding temperature control.', requiredContext: 'Show hot holding cabinet or equipment with temperature display.', completed: false },
        { id: '12', title: 'Allergen Storage Separation', description: 'Check allergen ingredient separation.', requiredContext: 'Show allergen ingredients stored separately with clear labels.', completed: false },
      ];
    
    default:
      return baseSteps;
  }
};

// ---- Public API ----

export const generateInspectionPlan = async (
  info: BusinessInfo
): Promise<InspectionPlan> => {
  const steps = getStandardChecklistByType(info.type);
  return { steps };
};

export const analyzePhoto = async (
  imageBase64: string,
  stepTitle: string,
  stepContext: string,
  info: BusinessInfo
): Promise<Omit<AnalysisResult, 'image'>> => {
  return retryableRequest(async () => {
    const systemPrompt = `You are a STRICT food safety inspector evaluating compliance photos.
Respond with ONLY valid JSON. No markdown, no code fences.`;

    const userPrompt = `FOOD SAFETY INSPECTION

Step: "${stepTitle}"
Required Photo: "${stepContext}"
Location: ${info.type} in ${info.location}

EVALUATION PROCESS:

1. FIRST - Verify the required item is visible and photo quality is adequate:
   - Can you clearly see what was requested?
   - Is the photo angle, focus, and lighting sufficient?
   - If NO → return NEEDS_RETAKE

2. THEN - Check compliance against food safety standards:

Handwashing Stations (hot water, soap, drying):
- PASS: Hot water running with steam/heat visible, soap dispenser mounted with adequate fill, paper towels/dryer present
- WARNING: Lukewarm water, low soap level (but not empty), damaged dispenser still functional, low paper towels
- FAIL: No hot water, empty/missing soap dispenser, no hand drying available

Temperature Monitoring (refrigerators, freezers, hot holding):
- PASS: Thermometer visible, refrigerator ≤41°F, freezer ≤0°F, hot holding ≥135°F
- WARNING: Temperature within 2°F of limit, thermometer present but placement questionable, uncalibrated device
- FAIL: No thermometer visible, refrigerator >41°F, freezer >0°F, hot holding <135°F

Food Storage (separation, labeling, containers):
- PASS: Raw meat stored below ready-to-eat, all containers dated and sealed, proper organization
- WARNING: Faded but readable labels, slight disorganization, containers sealed but not optimal
- FAIL: Raw meat above ready-to-eat, missing date labels, uncovered food, food stored on floor

Cleanliness & Equipment (surfaces, cutting boards, sinks, equipment):
- PASS: Clean surfaces, no visible debris, equipment well-maintained, proper labels on sinks
- WARNING: Minor stains or wear, light dust, slight clutter, faded labels still readable
- FAIL: Visible dirt/grime/grease, mold, pest evidence, food debris buildup, deep grooves in cutting boards, missing labels

RESPONSE FORMAT:

If photo unusable:
{"status":"NEEDS_RETAKE","feedback":"Cannot clearly see [specific item]. Please retake with [specific instruction].","recommendation":"","detectedItems":[],"box_2d":[]}

If violations found:
{"status":"FAIL|WARNING","feedback":"[Describe what you see]. This violates [standard].","recommendation":"[Specific corrective action]","detectedItems":["item1","item2"],"box_2d":[{"ymin":100,"xmin":100,"ymax":200,"xmax":200,"label":"violation description"}]}

If compliant:
{"status":"PASS","feedback":"[Describe compliant conditions visible]. Meets food safety requirements.","recommendation":"","detectedItems":["compliant items"],"box_2d":[]}`;

    const userMessage = {
      role: 'user',
      content: [
        { type: 'text', text: userPrompt },
        {
          type: 'image_url',
          image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
        },
      ],
    };

    try {
      const raw = await callAI(
        [{ role: 'system', content: systemPrompt }, userMessage],
        REQUEST_CONFIG.photoAnalysisTemperature,
        REQUEST_CONFIG.photoTimeout,
        true // vision model
      );

      // Strip markdown code fences if the model wraps its response
      const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/,'').trim();
      const result = JSON.parse(cleaned);

      if (result.box_2d && Array.isArray(result.box_2d)) {
        result.box_2d = result.box_2d.filter((box: any) => {
          const width = box.xmax - box.xmin;
          const height = box.ymax - box.ymin;
          return width >= 20 && height >= 20 && width <= 900 && height <= 900;
        });
      }

      return {
        status: result.status as InspectionStatus,
        feedback: result.feedback,
        recommendation: result.recommendation,
        detectedItems: result.detectedItems || [],
        box_2d: result.box_2d || [],
      };
    } catch (error) {
      console.error('Error analyzing photo:', error);
      return {
        status: InspectionStatus.WARNING,
        feedback: 'AI analysis temporarily unavailable. Please check your connection and try again.',
        detectedItems: [],
        recommendation: 'Verify this item manually and retry the analysis.',
        box_2d: [],
      };
    }
  });
};

export const generateFinalReport = async (
  info: BusinessInfo,
  steps: any[]
): Promise<FinalReport> => {
  return retryableRequest(async () => {
    const completedSteps = steps.filter((s) => !s.skipped && s.result);
    const skippedCount = steps.filter((s) => s.skipped).length;

    if (completedSteps.length === 0) {
      return {
        overallScore: 0,
        summary: `Inspection incomplete. All ${steps.length} steps were skipped.`,
        criticalViolations: 0,
        majorViolations: 0,
        minorViolations: 0,
        totalEstimatedCost: '$0',
        readinessScore: 0,
        costBreakdown: [],
        detailedViolations: [],
        actionItems: [{ priority: 'High', task: 'Complete the inspection by photographing all required areas' }],
      };
    }

    const stepsForAnalysis = completedSteps.map((s) => ({
      id: s.id,
      title: s.title,
      result: {
        status: s.result.status,
        feedback: s.result.feedback,
        detectedItems: s.result.detectedItems,
      },
    }));

    const systemPrompt = `You are a certified health inspector writing an official compliance report.
You MUST respond with ONLY a valid JSON object. No explanations, no markdown, no code fences.
Your entire response must be parseable by JSON.parse().`;

    const userPrompt = `Generate a food safety compliance report for the inspection below.

BUSINESS:
- Name: ${info.name}
- Type: ${info.type}
- Location: ${info.location}
- Capacity: ${info.capacity}

INSPECTION RESULTS:
Completed: ${completedSteps.length} steps
Skipped: ${skippedCount} steps

${stepsForAnalysis.map(s => `[${s.result.status}] ${s.title} (id:${s.id}): ${s.result.feedback}`).join('\n')}

SCORING RULES:
- Base score: 100 points
- FAIL: -15 points each
- WARNING: -5 points each  
- PASS: 0 deduction
- Skipped steps: DO NOT affect score

REPORT REQUIREMENTS:
1. detailedViolations: Include EVERY step with FAIL or WARNING status
   - stepId, stepTitle, severity ("Critical" for FAIL, "Major"/"Minor" for WARNING)
   - issue: Short violation title
   - explanation: What was found and why it's a problem
   - regulationCitation: Real health code for ${info.location}
   - regulationText: One sentence regulation quote
   - fixCost: Realistic 2024 cost estimate (e.g. "$25-$50")

2. summary: Include mention of ${skippedCount > 0 ? skippedCount + ' skipped steps and ' : ''}findings

3. costBreakdown: One entry per violation {"item": "description", "estimatedCost": "$X"}

4. actionItems: Prioritized tasks with {"priority": "High|Medium|Low", "task": "action"}

RETURN ONLY THIS JSON:
{
  "overallScore": 0,
  "readinessScore": 0,
  "summary": "Professional summary mentioning ${skippedCount} skipped and all findings",
  "criticalViolations": 0,
  "majorViolations": 0,
  "minorViolations": 0,
  "totalEstimatedCost": "$0",
  "detailedViolations": [{"stepId":"1","stepTitle":"Title","severity":"Critical","issue":"Issue","explanation":"Details","regulationCitation":"Code","regulationText":"Quote","fixCost":"$0"}],
  "costBreakdown": [{"item":"Item","estimatedCost":"$0"}],
  "actionItems": [{"priority":"High","task":"Action"}]
}`;

    try {
      const raw = await callAI(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        REQUEST_CONFIG.defaultTemperature,
        REQUEST_CONFIG.reportTimeout
      );

      // Strip markdown code fences the model may add
      const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
      const report = JSON.parse(cleaned) as FinalReport;

      // Defensive defaults in case the model omits array fields.
      report.detailedViolations = Array.isArray(report.detailedViolations) ? report.detailedViolations : [];
      report.costBreakdown = Array.isArray(report.costBreakdown) ? report.costBreakdown : [];
      report.actionItems = Array.isArray(report.actionItems) ? report.actionItems : [];

      const failWarningStepIds = completedSteps
        .filter((s) => s.result.status === 'FAIL' || s.result.status === 'WARNING')
        .map((s) => s.id);

      report.detailedViolations = report.detailedViolations.filter((v) =>
        failWarningStepIds.includes(v.stepId)
      );
      
      // Ensure ALL FAIL/WARNING steps have violations in report
      const violationStepIds = report.detailedViolations.map(v => v.stepId);
      const missingViolations = completedSteps.filter(s => 
        (s.result.status === 'FAIL' || s.result.status === 'WARNING') && 
        !violationStepIds.includes(s.id)
      );
      
      // Add missing violations that AI didn't generate
      for (const step of missingViolations) {
        report.detailedViolations.push({
          stepId: step.id,
          stepTitle: step.title,
          severity: step.result.status === 'FAIL' ? 'Critical' : 'Major',
          issue: step.title,
          explanation: step.result.feedback,
          regulationCitation: 'Health Code Violation',
          regulationText: 'Food establishments must maintain proper safety standards.',
          fixCost: step.result.status === 'FAIL' ? '$50-$150' : '$25-$75'
        });
      }
      
      report.criticalViolations = report.detailedViolations.filter((v) => v.severity === 'Critical').length;
      report.majorViolations = report.detailedViolations.filter((v) => v.severity === 'Major').length;
      report.minorViolations = report.detailedViolations.filter((v) => v.severity === 'Minor').length;
      
      // Add skipped items mention to summary if not present
      if (skippedCount > 0 && !report.summary.toLowerCase().includes('skip')) {
        report.summary = `${report.summary} Note: ${skippedCount} step(s) were skipped and not evaluated.`;
      }

      return report;
    } catch (error) {
      console.error('Error generating report:', error);
      return {
        overallScore: 0,
        summary: 'Error generating report. Please retry.',
        criticalViolations: 0,
        majorViolations: 0,
        minorViolations: 0,
        totalEstimatedCost: '$0',
        costBreakdown: [],
        detailedViolations: [],
        readinessScore: 0,
        actionItems: [{ priority: 'High', task: 'Retry report generation' }],
      };
    }
  });
};
