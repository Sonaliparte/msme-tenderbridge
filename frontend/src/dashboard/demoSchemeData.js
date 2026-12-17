const officialSchemeDirectory = 'https://www.myscheme.gov.in/'

export const demoGovernmentSchemes = [
  {
    id: 'pmegp',
    name: 'Prime Minister’s Employment Generation Programme (PMEGP)',
    category: 'Enterprise creation',
    description: 'Government programme associated with establishing micro-enterprises. Check the current official guidelines for scope and eligibility.',
  },
  {
    id: 'cgtmse',
    name: 'Credit Guarantee Scheme for Micro and Small Enterprises (CGTMSE)',
    category: 'Credit access',
    description: 'Credit-guarantee support for eligible lending to micro and small enterprises. Terms depend on current scheme rules and lender assessment.',
  },
  {
    id: 'pm-vishwakarma',
    name: 'PM Vishwakarma',
    category: 'Artisans and craftspeople',
    description: 'Government programme for traditional artisans and craftspeople. Check the notified trades and current requirements on the official portal.',
  },
  {
    id: 'ramp',
    name: 'Raising and Accelerating MSME Performance (RAMP)',
    category: 'MSME competitiveness',
    description: 'Programme supporting improvements to the MSME ecosystem and competitiveness. Availability and implementation can vary by component and location.',
  },
  {
    id: 'sfurti',
    name: 'Scheme of Fund for Regeneration of Traditional Industries (SFURTI)',
    category: 'Traditional industries',
    description: 'Cluster-oriented support programme for traditional industries. Check current cluster calls and official guidelines.',
  },
  {
    id: 'mse-cdp',
    name: 'Micro and Small Enterprises Cluster Development Programme (MSE-CDP)',
    category: 'Cluster development',
    description: 'Programme supporting cluster development and common facilities for micro and small enterprises, subject to current guidelines.',
  },
  {
    id: 'procurement-marketing-support',
    name: 'Procurement and Marketing Support Scheme (PMS)',
    category: 'Market access',
    description: 'MSME market-access support programme. Event schedules, application windows, and conditions must be checked with the official source.',
  },
  {
    id: 'international-cooperation',
    name: 'International Cooperation Scheme',
    category: 'Market access',
    description: 'MSME international cooperation and market-development programme. Check the latest official guidelines and open calls.',
  },
  {
    id: 'national-sc-st-hub',
    name: 'National SC-ST Hub (NSSH)',
    category: 'Entrepreneur support',
    description: 'Government initiative supporting Scheduled Caste and Scheduled Tribe entrepreneurs and their participation in public procurement.',
  },
  {
    id: 'esdp',
    name: 'Entrepreneurship and Skill Development Programme (ESDP)',
    category: 'Skills and training',
    description: 'MSME entrepreneurship and skill-development programme. Training availability depends on current schedules and implementing centres.',
  },
  {
    id: 'coir-vikas-yojana',
    name: 'Coir Vikas Yojana (CVY)',
    category: 'Sector development',
    description: 'Government programme for the coir sector. Check current components and guidelines with the official scheme directory.',
  },
  {
    id: 'khadi-gramodyog-vikas-yojana',
    name: 'Khadi Gramodyog Vikas Yojana (KGVY)',
    category: 'Traditional industries',
    description: 'Government programme associated with development of khadi and village industries. Current components should be confirmed officially.',
  },
  {
    id: 'pmfme',
    name: 'PM Formalisation of Micro Food Processing Enterprises Scheme (PMFME)',
    category: 'Food processing',
    description: 'Programme focused on formalisation and support for micro food-processing enterprises. Check current application and state-level guidance.',
  },
  {
    id: 'pmmy-mudra',
    name: 'Pradhan Mantri MUDRA Yojana (PMMY)',
    category: 'Credit access',
    description: 'Government-backed initiative for access to credit for eligible micro-enterprise activities through participating lending institutions.',
  },
  {
    id: 'stand-up-india',
    name: 'Stand-Up India',
    category: 'Entrepreneur support',
    description: 'Bank-financing initiative for eligible entrepreneurs. Check current scheme rules and lending requirements before applying.',
  },
  {
    id: 'startup-india',
    name: 'Startup India',
    category: 'Startup support',
    description: 'Government initiative supporting the startup ecosystem. Recognition, benefits, and application details are governed by current official criteria.',
  },
  {
    id: 'zed-certification',
    name: 'MSME Sustainable (ZED) Certification Scheme',
    category: 'Quality and sustainability',
    description: 'MSME certification initiative focused on quality and environmental performance. Check current certification levels and requirements.',
  },
  {
    id: 'msme-lean',
    name: 'MSME Competitive (Lean) Scheme',
    category: 'Productivity',
    description: 'Programme promoting lean manufacturing practices among MSMEs. Check current implementation details with the official source.',
  },
  {
    id: 'mse-gift',
    name: 'MSE Green Investment and Financing for Transformation (MSE-GIFT)',
    category: 'Green transition',
    description: 'MSME green-transition financing initiative. Check current availability, participating lenders, and official guidelines.',
  },
  {
    id: 'mse-spice',
    name: 'MSE Scheme for Promotion and Investment in Circular Economy (MSE-SPICE)',
    category: 'Circular economy',
    description: 'MSME circular-economy investment initiative. Check current availability, eligible activities, and official guidelines.',
  },
].map((scheme) => ({
  ...scheme,
  sourceUrl: officialSchemeDirectory,
  isDemoData: true,
}))
