import { BusinessInfo, InspectionPlan, AnalysisResult, InspectionStatus, FinalReport, BusinessType, InspectionStep } from "../types";

const PROXY_API_URL = 'http://localhost:3001/api/gemini';

const callGemini = async (messages: any[], temperature = 0.3, timeout = 60000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(PROXY_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages,
        temperature,
        responseFormat: { type: 'json_object' }
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  } catch (error: any) {
    clearTimeout(timeoutId);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout');
    }
    throw error;
  }
};

const retryableRequest = async <T>(
  fn: () => Promise<T>,
  maxRetries = 2,
  delay = 1000
): Promise<T> => {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      if (i === maxRetries - 1) throw error;
      console.log(`Retry ${i + 1}/${maxRetries} after error:`, error.message);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw new Error('Max retries exceeded');
};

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

export const generateInspectionPlan = async (info: BusinessInfo): Promise<InspectionPlan> => {
  const steps = getStandardChecklistByType(info.type);
  return { steps };
};

export const analyzePhoto = async (imageBase64: string, stepTitle: string, stepContext: string, info: BusinessInfo): Promise<Omit<AnalysisResult, 'image'>> => {
  return retryableRequest(async () => {
    const systemPrompt = `You are a certified health inspector conducting official food safety inspections. You must be:
- OBJECTIVE: Base findings only on what is clearly visible in the photo
- CONSERVATIVE: Only flag actual violations, not assumptions
- ACCURATE: Never hallucinate violations that aren't present
- SPECIFIC: If marking a violation, identify the exact object/issue

Always respond with valid JSON only.`;

    const userPrompt = `Analyze this photo for food safety inspection.

INSPECTION STEP: "${stepTitle}"
WHAT WAS REQUESTED: "${stepContext}"
BUSINESS: ${info.type} in ${info.location}

PHASE 1 - IMAGE VALIDATION:
1. Is the photo clear, well-lit, and in focus? If NO -> status: "NEEDS_RETAKE"
2. Does the photo show what was requested in the context? If NO -> status: "NEEDS_RETAKE"
3. Can you clearly see the relevant items/area? If NO -> status: "NEEDS_RETAKE"

PHASE 2 - COMPLIANCE ASSESSMENT (only if image passes validation):
Evaluate ONLY what is CLEARLY VISIBLE in the photo:

PASS Criteria:
- Fully compliant with food safety standards
- No violations detected
- Item/area meets requirements

WARNING Criteria:
- Minor issues present but not immediately dangerous
- Examples: slightly disorganized, minor wear on equipment, could be improved
- Does NOT require immediate action

FAIL Criteria:
- Critical food safety violation clearly visible
- Examples: no soap at handwash sink, food stored at unsafe temperature, cross-contamination risk, pest evidence, broken/unsanitary equipment
- Requires immediate corrective action

PHASE 3 - BOUNDING BOX RULES (CRITICAL):
ONLY provide box_2d array if status is "FAIL" or "WARNING" AND you can identify SPECIFIC objects representing violations.

Each box must identify ONE discrete physical object:
✓ CORRECT: A sponge sitting on the handwash sink ledge
✓ CORRECT: An uncovered food container
✓ CORRECT: A spray bottle of cleaner near food prep area
✓ CORRECT: Visible mold on equipment
✓ CORRECT: Food stored directly on the floor

✗ INCORRECT: Boxing "general clutter"
✗ INCORRECT: Boxing "disorganized area"
✗ INCORRECT: Boxing the entire surface/sink/counter
✗ INCORRECT: Boxing the main item being inspected
✗ INCORRECT: Boxing compliant items
✗ INCORRECT: Boxing things you assume but can't clearly see

MANDATORY:
- If status is "PASS" or "NEEDS_RETAKE", box_2d MUST be empty array []
- Only include boxes for ACTUAL violations you can clearly see
- Maximum 5 boxes per image
- Each box needs specific label (e.g., "Uncovered food container" not "Violation")
- Coordinates: [ymin, xmin, ymax, xmax] in 0-1000 scale

Return ONLY valid JSON:
{
  "status": "PASS|WARNING|FAIL|NEEDS_RETAKE",
  "feedback": "Clear explanation of findings. If NEEDS_RETAKE, explain what's wrong with the photo. If violation, describe exactly what you see and why it's a problem.",
  "recommendation": "Specific action to take (if applicable)",
  "detectedItems": ["List of items clearly visible in photo"],
  "box_2d": [
    {"ymin": 100, "xmin": 100, "ymax": 200, "xmax": 200, "label": "Specific violation description"}
  ]
}`;

    try {
      const content = await callGemini([
        { role: 'system', content: systemPrompt },
        { 
          role: 'user', 
          content: [
            { type: 'text', text: userPrompt },
            { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${imageBase64}` } }
          ]
        }
      ], 0.2);

      const result = JSON.parse(content);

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
      console.error("Error analyzing photo:", error);
      return {
        status: InspectionStatus.WARNING,
        feedback: "AI analysis temporarily unavailable. Please check your connection and try again.",
        detectedItems: [],
        recommendation: "Verify this item manually and retry the analysis.",
        box_2d: []
      };
    }
  });
};

export const generateFinalReport = async (info: BusinessInfo, steps: any[]): Promise<FinalReport> => {
  return retryableRequest(async () => {
    const completedSteps = steps.filter(s => !s.skipped && s.result);
    const skippedCount = steps.filter(s => s.skipped).length;
    
    if (completedSteps.length === 0) {
      return {
        overallScore: 0,
        summary: `Inspection incomplete. All ${steps.length} steps were skipped. Complete the inspection to receive a compliance report.`,
        criticalViolations: 0,
        majorViolations: 0,
        minorViolations: 0,
        totalEstimatedCost: "$0",
        readinessScore: 0,
        costBreakdown: [],
        detailedViolations: [],
        actionItems: [{ 
          priority: 'High', 
          task: 'Complete the inspection by photographing all required areas' 
        }]
      };
    }

    const stepsForAnalysis = completedSteps.map(s => ({
      id: s.id,
      title: s.title,
      result: {
        status: s.result.status,
        feedback: s.result.feedback,
        detectedItems: s.result.detectedItems
      }
    }));

    const systemPrompt = `You are a certified health inspector writing an official compliance report. You must be:
- ACCURATE: Base violations ONLY on actual findings from inspection results
- CONSERVATIVE: Only report violations that were actually found with FAIL or WARNING status
- SPECIFIC: Cite real health codes for ${info.location}
- REALISTIC: Use actual 2024 market prices for remediation costs
- PROFESSIONAL: Maintain objective, constructive tone

IMPORTANT: If a step has status "PASS", DO NOT include it in detailedViolations array.
Only steps with "FAIL" or "WARNING" status should be in detailedViolations.

Always respond with valid JSON only.`;

    const userPrompt = `Generate a comprehensive final inspection report.

BUSINESS INFORMATION:
- Name: ${info.name}
- Type: ${info.type}
- Location: ${info.location}
- Capacity: ${info.capacity}

COMPLETED INSPECTION STEPS (${completedSteps.length} of ${steps.length}):
${JSON.stringify(stepsForAnalysis, null, 2)}

${skippedCount > 0 ? `NOTE: ${skippedCount} step(s) were skipped and should not affect the score.
` : ''}CRITICAL INSTRUCTIONS:

1. SCORING RULES:
   - Start with overallScore of 100
   - ONLY deduct for steps that were actually completed:
     * Deduct 15 points per step with status "FAIL"
     * Deduct 5 points per step with status "WARNING"
     * Status "PASS": NO deduction (this is GOOD)
   - readinessScore: Based only on completed steps (0-100)
   - If all completed steps are PASS, score should be 90-100
   - Skipped steps do NOT affect the score calculation

2. VIOLATIONS ARRAY - CRITICAL:
   - detailedViolations array should ONLY contain steps with status "FAIL" or "WARNING"
   - DO NOT include steps with status "PASS" in violations array
   - If a step has "PASS" status, it means it's compliant - this is GOOD
   - Empty violations array [] is CORRECT if all steps passed

3. VIOLATION SEVERITY:
   - Critical: Only for "FAIL" status
   - Major: For "WARNING" status with significant impact
   - Minor: For "WARNING" status with minimal impact

4. HEALTH CODE CITATIONS:
   - Research and cite ACTUAL health codes for ${info.location}
   - Include SHORT quote (1 sentence) of actual regulation

5. COST ESTIMATES:
   - Research actual 2024 market prices
   - Be precise with realistic estimates

Return ONLY valid JSON in this exact format:
{
  "overallScore": 95,
  "summary": "Professional assessment based ONLY on completed steps",
  "criticalViolations": 0,
  "majorViolations": 0,
  "minorViolations": 0,
  "totalEstimatedCost": "$0",
  "readinessScore": 95,
  "costBreakdown": [],
  "detailedViolations": [],
  "actionItems": [
    {"priority": "Low", "task": "Maintain current standards"}
  ]
}`;

    try {
      const content = await callGemini([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ], 0.3);

      const report = JSON.parse(content) as FinalReport;
      
      const failWarningStepIds = completedSteps
        .filter(s => s.result.status === 'FAIL' || s.result.status === 'WARNING')
        .map(s => s.id);
      
      report.detailedViolations = report.detailedViolations.filter(v => 
        failWarningStepIds.includes(v.stepId)
      );
      
      report.criticalViolations = report.detailedViolations.filter(v => v.severity === 'Critical').length;
      report.majorViolations = report.detailedViolations.filter(v => v.severity === 'Major').length;
      report.minorViolations = report.detailedViolations.filter(v => v.severity === 'Minor').length;
      
      return report;
    } catch (error) {
      console.error("Error generating report:", error);
      return {
        overallScore: 0,
        summary: "Error generating report. Please retry.",
        criticalViolations: 0,
        majorViolations: 0,
        minorViolations: 0,
        totalEstimatedCost: "$0",
        costBreakdown: [],
        detailedViolations: [],
        readinessScore: 0,
        actionItems: [{ priority: 'High', task: 'Retry report generation' }]
      };
    }
  });
};
