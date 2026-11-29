// English edition of the plan catalog (catalog.js holds the Arabic one).
// Same keys and placeholders: {tool}, {tool2}, {track}, {project}. Majors and
// tracks are keyed like the Arabic catalog, so a track found in either language
// maps to its counterpart here.

export const PHASE_NAMES = {
  orientation: 'Orientation and onboarding',
  learning: 'Learning and building foundations',
  contribution: 'Contributing to team work',
  project: 'Applied project',
  closure: 'Documentation and handover',
};

export const PHASE_THEMES = {
  orientation: ['Getting to know the organization and workplace', 'Understanding the workflow and tools'],
  learning: ['Building knowledge in {track}', 'Hands-on practice with {tool}', 'Guided work with the team'],
  contribution: ['Delivering real tasks for the team', 'Improving quality and reviews', 'Working more independently'],
  project: ['Analysing the requirements of {project}', 'Designing the solution', 'Implementation and build', 'Testing and refinement'],
  closure: ['Documentation and final presentation', 'Handover and final evaluation'],
};

export const PHASE_OBJECTIVES = {
  orientation: [
    "Understand the organization's structure and the team's roles",
    'Set up the work environment and obtain the required access',
    'Agree on goals and expectations with the workplace supervisor',
  ],
  learning: [
    'Build a solid foundation in {track} through practical work',
    "Become proficient with {tool} in the organization's context",
    "Understand the team's standards and established practices",
  ],
  contribution: [
    "Deliver real tasks from the team's plan on time",
    'Apply {tool2} to solve actual problems',
    'Take feedback on board and raise the quality of the output',
  ],
  project: [
    'Lead {project} from analysis to delivery',
    'Apply the skills gained in a complete, measurable solution',
    'Document technical decisions and share them with the team',
  ],
  closure: [
    'Document what was achieved and hand the knowledge over to the team',
    'Present the results to the workplace supervisor and the training unit',
  ],
};

export const COMMON_TASKS = {
  orientation: [
    "Attend the induction session and learn the organization's policies, safety and information-security rules",
    'Meet the workplace supervisor and agree on the training plan and communication channels',
    'Set up the work device, accounts and required tools',
    "Attend team meetings and observe the day-to-day workflow",
    "Read the department's internal guides and documents and summarize the key points",
    'Get to know the related departments and how the team coordinates with them',
    'Shadow a team member for a full working day and note what they do',
  ],
  closure: [
    "Write the final training report using the department's template",
    'Prepare a presentation of the results and lessons learned',
    'Hand over documents and files and run a knowledge-transfer session for the team',
    'Complete the self-assessment form and discuss it with the supervisor',
  ],
};

export const ONGOING_TASKS = {
  orientation: ['Keep daily notes on the systems and procedures in use', "Review the week's questions with the workplace supervisor"],
  learning: ['Apply what you learned in a short practical exercise and review it with the workplace supervisor', "Write down the week's questions and discuss them with the workplace supervisor"],
  contribution: ['Update the daily work log with what was done and the time spent', "Review the week's progress with the workplace supervisor and agree on next week's priorities"],
  project: ['Continue work on {project} and review progress with the workplace supervisor', "Document this week's project progress and update its plan", 'Present progress to the team and gather their feedback'],
  closure: ['Review the final report with the workplace supervisor and make the revisions'],
};

export const PROFESSIONAL_SKILLS = ['Professional communication', 'Time management', 'Teamwork', 'Problem solving', 'Receiving feedback and improving'];

export const WEEKLY_REPORT_TASK = 'Write the weekly report and submit it on the platform';

export const GENERIC_TASKS = {
  learning: [
    "Study the organization's procedures and policies in {track} and summarize them",
    'Self-study the fundamentals of {track} through a short course or a recognized resource',
    'Shadow an experienced colleague in {track} and document the work steps',
    'Practise with {tool} on simple real cases',
  ],
  contribution: [
    'Carry out daily tasks in {track} under the workplace supervisor and document them',
    'Handle a real request or case from start to close',
    'Document a recurring work procedure in a short guide for the team',
    'Take part in team meetings and present what was done',
    'Propose a small improvement to the way of working and trial it with the team',
  ],
  project: [
    'Identify a problem or improvement opportunity in {track} with the workplace supervisor',
    'Collect data and analyse the current situation',
    'Design the solution, the implementation plan and the success measures',
    'Implement the solution in stages and review it with the team',
    'Measure the impact and document the results and recommendations',
  ],
};

// Per major and track: what changes with the language. Tools are listed again
// because some are written in Arabic in the Arabic catalog.
export const MAJORS = {
  computer_science: {
    tracks: {
      web: { name: 'Web development', tools: ['React', 'Node.js', 'Git', 'REST APIs'], skills: ['React', 'JavaScript/TypeScript', 'REST API design', 'Git'], project: "a complete web feature for one of the organization's products" },
      ai: { name: 'Artificial intelligence and machine learning', tools: ['Python', 'scikit-learn', 'PyTorch', 'Jupyter'], skills: ['Python', 'Machine learning', 'Model evaluation', 'Data processing'], project: 'a machine-learning model that solves an operational problem for the organization' },
      mobile: { name: 'Mobile app development', tools: ['Flutter', 'Firebase', 'Git', 'REST APIs'], skills: ['Flutter/Dart', 'Mobile UI design', 'Service integration', 'Git'], project: 'a mobile app or a new feature in an existing app' },
    },
    tasks: {
      learning: ["Study the code structure of the team's main system", 'Complete a small training task using {tool}', "Read the team's coding and code-review standards", 'Run the project locally and trace a full request through it'],
      contribution: ["Fix a bug assigned from the team's backlog", 'Build a small feature with {tool2} and submit it for review', 'Write automated tests for part of the system', "Review a colleague's code and give constructive feedback", 'Improve the performance or readability of part of the code'],
      project: ['Write the requirements document for {project} and get it approved', 'Design the technical architecture and data model', 'Build the core of {project} using {tool}', 'Write tests and measure performance', 'Address review feedback and prepare the final version'],
    },
  },
  software_engineering: {
    tracks: {
      backend: { name: 'Backend development', tools: ['Node.js', 'PostgreSQL', 'Docker', 'Git'], skills: ['API design', 'Databases', 'Containers', 'Automated testing'], project: 'a new backend service or an improvement to an existing one' },
      qa: { name: 'Quality assurance and testing', tools: ['Playwright', 'Jest', 'Postman', 'CI/CD'], skills: ['Test case design', 'Test automation', 'API testing', 'Defect tracking'], project: 'an automated test suite for one of the organization\'s products' },
      devops: { name: 'DevOps and cloud infrastructure', tools: ['Docker', 'GitHub Actions', 'Linux', 'Terraform'], skills: ['CI/CD', 'Containers', 'Monitoring', 'Infrastructure as code'], project: "an automated deployment pipeline (CI/CD) for one of the organization's projects" },
    },
    tasks: {
      learning: ["Study the team's software development life cycle", 'Learn the development, test and production environments', 'Complete a training task using {tool}', 'Read the current architecture documents and summarize them'],
      contribution: ['Deliver a task from the current sprint and submit it for review', 'Improve the test coverage of a module', 'Document an undocumented technical procedure', 'Take part in the sprint review and present what was done', 'Automate a recurring task using {tool2}'],
      project: ['Analyse the requirements of {project} and define acceptance criteria', 'Design the solution and document it with UML diagrams', 'Build {project} in small, reviewable increments', 'Set up the tests and the continuous-integration pipeline', 'Measure results before and after the improvement and document them'],
    },
  },
  information_systems: {
    tracks: {
      ba: { name: 'Business analysis', tools: ['BPMN', 'Jira', 'Excel', 'Figma'], skills: ['Requirements gathering', 'Process modelling', 'Writing user stories', 'Gap analysis'], project: 'a study to improve an operational process, with a prototype of the solution' },
      erp: { name: 'Enterprise resource planning (ERP)', tools: ['SAP', 'Oracle ERP', 'Excel', 'SQL'], skills: ['ERP modules', 'System configuration', 'Master data management', 'User support'], project: 'an improvement or automation of a procedure inside the ERP system' },
      bi: { name: 'Business intelligence', tools: ['Power BI', 'SQL', 'Excel', 'DAX'], skills: ['SQL', 'Dashboard design', 'Data modelling', 'Data storytelling'], project: 'a performance dashboard for a department of the organization' },
    },
    tasks: {
      learning: ["Study the organization's information systems and the data flows between them", 'Practise {tool} on a real case from the organization', 'Interview key users to understand their needs', "Read the organization's data governance policies"],
      contribution: ['Document a current (as-is) work procedure as a process diagram', 'Prepare an analytical report using {tool2}', 'Take part in user acceptance testing (UAT) of a new system', 'Support users and handle incoming help requests', 'Clean and reconcile an operational dataset'],
      project: ['Define the scope of {project} and its success indicators', 'Design the target (to-be) process or data model', 'Build the prototype using {tool}', 'Test the solution with users and collect feedback', 'Prepare implementation recommendations and an operating plan'],
    },
  },
  cybersecurity: {
    tracks: {
      soc: { name: 'Security operations centre (SOC)', tools: ['SIEM', 'Splunk', 'Wireshark', 'MITRE ATT&CK'], skills: ['Log analysis', 'Threat detection', 'Incident response', 'Writing detection rules'], project: 'a set of detection rules and response playbooks for specific threats' },
      grc: { name: 'Governance, risk and compliance (GRC)', tools: ['NCA ECC controls', 'ISO 27001', 'Excel', 'Risk assessment tools'], skills: ['Risk assessment', 'Compliance with the National Cybersecurity Authority controls', 'Policy writing', 'Auditing'], project: 'a compliance gap assessment against the NCA controls for a specific department' },
      pentest: { name: 'Penetration testing', tools: ['Burp Suite', 'Nmap', 'Kali Linux', 'OWASP'], skills: ['Vulnerability scanning', 'Web application testing', 'Vulnerability reporting', 'OWASP Top 10'], project: 'an authorized penetration test of an internal application with a remediation report' },
    },
    tasks: {
      learning: ["Study the organization's information security and data classification policies", 'Practise {tool} in an isolated test environment', 'Review the relevant National Cybersecurity Authority controls', 'Shadow a senior analyst in their daily work'],
      contribution: ['Analyse, classify and document security alerts', "Take part in vulnerability assessments of internal systems under the team's supervision", 'Update a security procedure using {tool2}', 'Prepare security awareness material for staff', 'Review user permissions or system settings against a checklist'],
      project: ['Define the scope of {project} and obtain the required approvals', 'Collect data and run the assessment using a recognized methodology', 'Analyse the findings and rank the risks by impact', 'Prepare the remediation plan and recommendations', 'Review the results with the security team'],
    },
  },
  data_science: {
    tracks: {
      analytics: { name: 'Data analysis', tools: ['Python', 'Pandas', 'SQL', 'Power BI'], skills: ['Exploratory analysis', 'Applied statistics', 'SQL', 'Data visualization'], project: 'an analytical study that answers an important business question for the organization' },
      ml: { name: 'Machine learning engineering', tools: ['Python', 'scikit-learn', 'MLflow', 'Docker'], skills: ['Model building', 'Feature engineering', 'Model evaluation', 'Model deployment'], project: 'a deployed predictive model with performance monitoring' },
      genai: { name: 'Generative AI applications', tools: ['Python', 'Claude API', 'Vector databases', 'FastAPI'], skills: ['Prompt engineering', 'Retrieval-augmented generation (RAG)', 'Evaluating model outputs', 'Building services'], project: "an AI assistant grounded in the organization's documents, with an evaluation method" },
    },
    tasks: {
      learning: ["Learn the organization's data sources and the rules for accessing them", 'Run an exploratory analysis of a dataset using {tool}', 'Study the data privacy policies and the Personal Data Protection Law', 'Review models or reports the team prepared before'],
      contribution: ['Clean and prepare a dataset for an ongoing project', 'Prepare an analytical report or dashboard using {tool2}', 'Try a baseline model and compare it with the current solution', 'Document the data processing steps so they can be reproduced', 'Present analytical findings to the team'],
      project: ['Frame the business question and success measures of {project}', 'Collect and prepare the data and engineer the features', 'Build the solution and try several approaches using {tool}', 'Evaluate the results and analyse the errors', 'Prepare the solution for use and document it'],
    },
  },
  electrical_engineering: {
    tracks: {
      power: { name: 'Electrical power systems', tools: ['ETAP', 'AutoCAD Electrical', 'Measuring instruments', 'SBC codes'], skills: ['Load analysis', 'Short-circuit studies', 'Protection systems', 'Reading drawings'], project: 'a load study and distribution diagram for a facility or part of one' },
      control: { name: 'Control and automation', tools: ['PLC', 'SCADA', 'MATLAB/Simulink', 'HMI'], skills: ['PLC programming', 'SCADA systems', 'Control loops', 'Reading P&IDs'], project: 'an automated control program or an improvement to an existing control loop' },
      renewable: { name: 'Renewable energy', tools: ['PVsyst', 'HOMER', 'AutoCAD', 'Excel'], skills: ['Solar system design', 'Feasibility analysis', 'Grid integration', 'Energy efficiency'], project: 'a design and feasibility study for a solar power system' },
    },
    tasks: {
      learning: ["Study the facility's electrical drawings and safety systems", 'Practise {tool} with an engineer from the team', 'Accompany the maintenance or operations team on a site walk-through', 'Review the standards and codes the organization applies'],
      contribution: ['Prepare engineering calculations for an assigned task and review them with the responsible engineer', 'Update drawings or equipment lists using {tool2}', 'Take part in equipment inspection or testing and document the results', 'Prepare a technical report on a fault or operating condition', 'Attend a coordination meeting with contractors or other departments'],
      project: ['Gather the technical data needed for {project}', 'Carry out the calculations and design using {tool}', 'Verify the design against codes and standards', 'Prepare the drawings and bills of quantities', 'Prepare the technical report and recommendations'],
    },
  },
  mechanical_engineering: {
    tracks: {
      design: { name: 'Mechanical design', tools: ['SolidWorks', 'ANSYS', 'AutoCAD', 'GD&T'], skills: ['3D modelling', 'Stress analysis', 'Production drawings', 'Material selection'], project: 'the design or redesign of a part or assembly, with its analysis' },
      hvac: { name: 'Heating, ventilation and air conditioning (HVAC)', tools: ['HAP', 'AutoCAD MEP', 'Revit MEP', 'ASHRAE'], skills: ['Heat load calculation', 'Duct design', 'Equipment selection', 'Energy efficiency'], project: 'an air-conditioning system design for a specific space' },
      maintenance: { name: 'Maintenance and reliability', tools: ['SAP PM', 'Vibration analysis', 'RCM', 'Excel'], skills: ['Preventive maintenance', 'Failure analysis', 'Spare parts management', 'Reliability indicators'], project: 'a reliability-centred maintenance plan for a critical piece of equipment' },
    },
    tasks: {
      learning: ['Learn the main equipment and processes on site', 'Practise {tool} through a small design or analysis task', 'Study the safety procedures and work permits', 'Review the records or drawings of a previous project'],
      contribution: ['Prepare drawings or calculations for an assigned task using {tool2}', 'Take part in a site inspection and write the findings report', 'Analyse operating or failure data for a piece of equipment', 'Update a technical document or specification list', 'Attend a technical meeting and follow up on the assigned items'],
      project: ['Define the requirements and criteria of {project}', 'Prepare the initial design or analysis using {tool}', 'Verify the results and compare the alternatives', 'Prepare the final drawings and specifications', 'Estimate the cost and impact and document the recommendations'],
    },
  },
  industrial_engineering: {
    tracks: {
      quality: { name: 'Quality and continuous improvement', tools: ['Lean Six Sigma', 'Minitab', 'Excel', 'The seven basic quality tools'], skills: ['Process analysis', 'Statistical quality control', 'DMAIC methodology', 'Change management'], project: 'a DMAIC improvement project for a specific process' },
      supply: { name: 'Supply chain and logistics', tools: ['SAP MM', 'Excel', 'Power BI', 'Inventory models'], skills: ['Demand planning', 'Inventory management', 'Supplier analysis', 'Distribution optimization'], project: 'a model to optimize inventory levels or distribution routes' },
      operations: { name: 'Operations and production management', tools: ['Arena simulation', 'Excel Solver', 'Time and motion study', 'Power BI'], skills: ['Production planning', 'Line balancing', 'Simulation', 'Capacity analysis'], project: 'a study to raise production capacity or reduce cycle time' },
    },
    tasks: {
      learning: ['Map the value stream of a key process in the organization', 'Practise {tool} with real data', 'Learn the approved performance indicators and how they are measured', 'Observe the operations on site and document them'],
      contribution: ['Collect time or operating data and analyse it using {tool2}', 'Prepare a periodic performance indicator report', 'Take part in an improvement (Kaizen) workshop with the team', 'Update a standard operating procedure (SOP)', 'Analyse the root cause of a recurring problem'],
      project: ['Define the problem behind {project} and measure the current state', 'Analyse the causes and identify improvement opportunities', 'Design the solution or model using {tool}', 'Pilot the solution and measure its impact', 'Prepare the sustainment plan and recommendations'],
    },
  },
  civil_engineering: {
    tracks: {
      structural: { name: 'Structural design', tools: ['ETABS', 'SAFE', 'AutoCAD', 'Saudi Building Code'], skills: ['Structural analysis', 'Reinforced concrete design', 'Reading drawings', 'Saudi Building Code'], project: 'the analysis and design of a structural element or part of a building' },
      construction: { name: 'Project and construction management', tools: ['Primavera P6', 'MS Project', 'AutoCAD', 'Excel'], skills: ['Scheduling', 'Quantity take-off', 'Construction follow-up', 'Site quality management'], project: 'a schedule and monitoring plan for part of an ongoing project' },
      transport: { name: 'Transportation and road engineering', tools: ['Civil 3D', 'Synchro', 'AutoCAD', 'Excel'], skills: ['Geometric road design', 'Traffic studies', 'Intersection analysis', 'Road safety'], project: 'a traffic study and improvement for an intersection or road' },
    },
    tasks: {
      learning: ["Visit the sites and learn the project's current stages", 'Practise {tool} on part of a real project', "Study the project's drawings and contract specifications", 'Learn the site safety procedures'],
      contribution: ['Calculate the quantities of a project item and review them', 'Prepare a daily or weekly site progress report', 'Take part in work handover or materials testing and document the results', 'Update drawings or schedules using {tool2}', 'Attend the project coordination meeting and follow up on the minutes'],
      project: ['Gather the data and requirements of {project}', 'Prepare the analysis or schedule using {tool}', 'Check compliance with codes and specifications', 'Prepare the final drawings or schedules', 'Prepare the technical report and present it to the responsible engineer'],
    },
  },
};
