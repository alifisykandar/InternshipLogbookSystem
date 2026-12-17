/**
 * Authentic pre-seeded internship logbook dataset derived from the original
 * PHP logbook seed (07 Sept 2026 - 23 Oct 2026 at CTRM MIS Department).
 */

export const INITIAL_DEPARTMENTS = [
  { id: 'dept-mis', name: 'Management Information Systems (MIS)' },
  { id: 'dept-eng', name: 'Engineering & Technology' },
  { id: 'dept-qa', name: 'Quality Assurance & Testing Lab' },
  { id: 'dept-scm', name: 'Supply Chain Management' },
  { id: 'dept-hr', name: 'Human Resources & Administration' },
];

export const INITIAL_USERS = [
  {
    id: 'user-intern-1',
    name: 'Alif Isykandar',
    email: 'alif.isykandar@gmail.com',
    passwordHash: 'student123',
    role: 'intern',
    departmentId: 'dept-mis',
    supervisorId: 'user-sup-1',
    studentId: '2024229426',
    institutionLine1: 'UNIVERSITI TEKNOLOGI MARA',
    institutionLine2: 'CAWANGAN MELAKA',
    institutionLine3: 'KAMPUS JASIN',
    organizationName: 'CTRM (Composites Technology Research Malaysia)',
    organizationAddress: 'Composites Technology City, Batu Berendam, 75350 Melaka',
    trainingStart: '2026-09-07',
    trainingEnd: '2026-12-18',
    createdAt: '2026-09-01T08:30:00Z',
  },
  {
    id: 'user-intern-2',
    name: 'Nur Aisyah Binti Zulkifli',
    email: 'aisyah@student.uitm.edu.my',
    passwordHash: 'student123',
    role: 'intern',
    departmentId: 'dept-mis',
    supervisorId: 'user-sup-1',
    studentId: '2024229518',
    institutionLine1: 'UNIVERSITI TEKNOLOGI MARA',
    institutionLine2: 'CAWANGAN MELAKA',
    institutionLine3: 'KAMPUS JASIN',
    organizationName: 'CTRM (Composites Technology Research Malaysia)',
    organizationAddress: 'Composites Technology City, Batu Berendam, 75350 Melaka',
    trainingStart: '2026-09-14',
    trainingEnd: '2026-12-25',
    createdAt: '2026-09-04T09:15:00Z',
  },
  {
    id: 'user-sup-1',
    name: 'En. Hakim Rahman',
    email: 'supervisor@logbook.my',
    passwordHash: 'supervisor123',
    role: 'supervisor',
    departmentId: 'dept-mis',
    supervisorId: null,
    createdAt: '2026-08-15T08:00:00Z',
  },
  {
    id: 'user-sup-2',
    name: 'Pn. Farah Nabila',
    email: 'farah.eng@logbook.my',
    passwordHash: 'supervisor123',
    role: 'supervisor',
    departmentId: 'dept-eng',
    supervisorId: null,
    createdAt: '2026-08-20T08:00:00Z',
  },
  {
    id: 'user-admin-1',
    name: 'System Administrator',
    email: 'admin@logbook.my',
    passwordHash: 'admin123',
    role: 'admin',
    departmentId: 'dept-hr',
    supervisorId: null,
    createdAt: '2026-08-01T08:00:00Z',
  },
];

const ALIF_RAW_LOGS = [
  // Week 1 (Approved)
  ['2026-09-07', 8.0, 'approved', 'assets/campus-archive.jpg', [
    'History of CTRM and DRB-HICOM',
    'Safety, Health, Environment Department Briefing',
    'Management Information System Department briefing',
    'Anti Bribery Management System briefing',
    'Cost Optimization Initiative briefing',
    'Quality Departments briefing',
    'Compensation, Benefits and Payroll briefing',
    'Employee Relation, Administration and Security briefing',
  ]],
  ['2026-09-08', 8.0, 'approved', null, [
    'Culture Transformation Awareness',
    'Introduction of Composite Manufacturing',
    'Tour around CTRM',
  ]],
  ['2026-09-09', 8.0, 'approved', null, [
    'Introduction from CTRM Testing Lab',
    'Dept: Testing, Calibration, Training and Consultation',
    'Industrial Relations Talk',
    'Program Management Division Talk',
    'Facility, Equipment, Maintenance Briefing',
    'Supply Chain Management Dept Talk',
    'Business Development Introduction',
    'Engineering and Technology Dept',
    'Product, Planning Control Briefing',
  ]],
  ['2026-09-10', 8.0, 'approved', null, [
    'Learned the standard operating procedures (SOP) for answering IT helpdesk calls and troubleshooting MIS-related issues for staff.',
    'Trained on using remote desktop software to assist users and troubleshoot computer issues remotely.',
    'Learned user account management procedures, specifically verifying and unlocking locked user domain accounts.',
  ]],
  ['2026-09-11', 8.0, 'approved', null, [
    'Assisted with hardware setup and cable management for desktop workstations.',
    'Gained hands-on experience installing and upgrading RAM (Random Access Memory) modules in desktop PCs.',
    'Learned troubleshooting techniques to resolve common Microsoft Excel errors and application issues reported by users.',
  ]],

  // Week 2 (Approved)
  ['2026-09-14', 8.0, 'approved', 'assets/hardware-lab.jpg', [
    'Learned to identify the specific internal web platforms used by staff to properly triage inquiries and redirect out-of-scope issues to the relevant departments.',
    'Investigated reported Microsoft Teams connection issues and determined it was a widespread incident affecting multiple users, likely due to a server outage or service disruption.',
    'Performed hardware upgrades by installing additional RAM modules into desktop PCs to enhance system performance.',
  ]],
  ['2026-09-15', 8.0, 'approved', null, [
    'Diagnosed staff workstations experiencing frequent lagging and freezing issues, identifying insufficient RAM capacity as the primary bottleneck.',
    'Managed user account access by verifying and unlocking locked employee domain accounts.',
    'Troubleshot a desktop display failure; initially suspected a faulty HDMI cable, but after testing with an alternative cable with no success, concluded that the issue was likely caused by a motherboard failure.',
  ]],
  ['2026-09-16', 0.0, 'approved', null, [
    'Cuti Hari Malaysia (Malaysia Day public holiday).',
  ]],
  ['2026-09-17', 8.0, 'approved', null, [
    'Conducted IT hardware inventory checks and updated stock records for computer peripherals, specifically tracking and counting available HDMI cables.',
    'Troubleshot and resolved user printing issues, ensuring proper connection to network printers and clearing print queue errors.',
    'Assisted staff in troubleshooting and resolving connectivity issues to restore access to company servers and network shared drives.',
  ]],
  ['2026-09-18', 8.0, 'approved', null, [
    'Troubleshot and repaired hardware-related issues on staff laptops to restore functionality.',
    'Managed user account access by verifying and unlocking locked employee domain accounts.',
    'Conducted post-repair quality checks and follow-up testing on staff workstations to verify hardware stability and ensure all issues were fully resolved.',
  ]],

  // Week 3 (Approved)
  ['2026-09-21', 8.0, 'approved', 'assets/studio-desk.jpg', [
    'Managed user access permissions by verifying identities and unlocking restricted employee domain accounts.',
    'Troubleshot software corruption issues by reinstalling and reconfiguring Microsoft Excel on affected user workstations.',
    'Learned about local administrator privileges, system permissions, and the operational controls available to IT administrators on corporate machines.',
  ]],
  ['2026-09-22', 8.0, 'approved', null, [
    'Managed user access permissions by verifying employee identities and unlocking restricted domain accounts.',
    'Configured, routed, and tested network Ethernet cabling to establish reliable local area network (LAN) connectivity for workstations.',
    'Prepared and configured software installers and setup files to facilitate application deployment on staff workstations.',
  ]],
  ['2026-09-23', 8.0, 'approved', null, [
    'Learned the standard deployment procedures for assembling, configuring, and setting up new desktop workstations for staff use.',
    'Performed disk formatting, operating system reinstallation, and system cleanups to repurpose legacy PCs for new deployments.',
    'Troubleshot physical network connectivity issues by identifying, terminating, and replacing faulty Ethernet patch cables.',
  ]],
  ['2026-09-24', 8.0, 'approved', null, [
    'Managed routine user access by unlocking restricted employee accounts.',
    'Learned to troubleshoot and resolve login issues related to the Microsoft Authenticator app.',
    'Assisted staff with setting up and linking Microsoft Authenticator to their new mobile devices.',
  ]],
  ['2026-09-25', 8.0, 'approved', null, [
    'Managed user account access by verifying and unlocking locked employee domain accounts.',
    'Performed hardware upgrades by installing additional RAM modules into desktop PCs to enhance system performance.',
  ]],

  // Week 4 (Approved)
  ['2026-09-28', 0.0, 'approved', null, [
    'Took Annual Leave (AL) due to a car accident.',
  ]],
  ['2026-09-29', 8.0, 'approved', 'assets/sample-mis-desk.jpg', [
    'Investigated and troubleshot network connectivity issues at the factory\'s autoclave section.',
    'Learned how to set up audiovisual equipment, including cameras, speakers, and necessary cables for meetings and video conferences.',
  ]],
  ['2026-09-30', 8.0, 'approved', null, [
    'Used remote access to authorize administrator credentials for approved software installations on staff computers.',
    'Assisted MIS engineers with routine domain endpoint diagnostics.',
  ]],
  ['2026-10-01', 8.0, 'approved', null, [
    'Managed user account access by verifying and unlocking locked employee domain accounts.',
    'Checked out IT hardware inventory items: one Dell monitor and HDMI cable for staff deployment.',
  ]],
  ['2026-10-02', 8.0, 'approved', null, [
    'Unlocked locked user accounts for factory staff.',
    'Set up and configured 6 HP monitors for the programmer event.',
    'Assisted end-users with general IT support requests.',
  ]],

  // Week 5 (Pending Supervisor Review)
  ['2026-10-05', 8.0, 'pending', 'assets/hardware-lab.jpg', [
    'Unlocked locked user accounts for factory staff.',
    'Formatted and set up a new desktop PC for a new user.',
    'Guided staff on how to properly install and replace printer toner cartridges.',
  ]],
  ['2026-10-06', 0.0, 'pending', null, [
    'Attended MUET examination (approved academic leave).',
  ]],
  ['2026-10-07', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Troubleshot a desktop startup problem and replaced its faulty CMOS battery.',
    'Conducted network cable testing and replaced damaged Ethernet connections.',
  ]],
  ['2026-10-08', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Assisted staff in setting up Microsoft Authenticator on their mobile devices.',
    'Installed and updated software packages on newly assigned staff PCs.',
  ]],
  ['2026-10-09', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Checked and organized IT hardware inventory in the storage room.',
    'Resolved local printer connection and print queue issues for users.',
  ]],

  // Week 6 (Pending Supervisor Review)
  ['2026-10-12', 8.0, 'pending', 'assets/studio-desk.jpg', [
    'Unlocked locked user accounts for factory staff.',
    'Checked and organized IT hardware inventory in the storage room.',
    'Resolved local printer connection and print queue issues for users.',
  ]],
  ['2026-10-13', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Assisted users with Microsoft Teams login and server connection issues.',
    'Reinstalled and fixed corrupted Microsoft Excel software on user laptops.',
  ]],
  ['2026-10-14', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Set up audio and display connections (camera, TV, speaker) for meeting rooms.',
    'Verified staff network drive access permissions and server connections.',
  ]],
  ['2026-10-15', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Handled basic desktop hardware upgrades, including installing RAM modules.',
    'Assisted staff with out-of-scope inquiries by directing them to the right department.',
  ]],
  ['2026-10-16', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Learned to troubleshoot and resolve IP phone and landline connection issues across various factory areas.',
    'Performed routine maintenance checks on refurbished office workstations.',
  ]],

  // Week 7 (Pending Supervisor Review)
  ['2026-10-19', 8.0, 'pending', 'assets/sample-mis-desk.jpg', [
    'Unlocked locked user accounts for factory staff.',
    'Followed up on user feedback after resolving recent hardware and phone system issues.',
    'Organized hardware components and separated working parts from disposable items.',
  ]],
  ['2026-10-20', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Updated hardware asset records in the MIS inventory system.',
  ]],
  ['2026-10-21', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Installed RAM upgrades for requested workstation units.',
  ]],
  ['2026-10-22', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Diagnosed and resolved remote desktop access failures on production floor PCs.',
  ]],
  ['2026-10-23', 8.0, 'pending', null, [
    'Unlocked locked user accounts for factory staff.',
    'Completed weekly workstation maintenance checklist and handed over open tickets.',
  ]],
];

const AISYAH_RAW_LOGS = [
  ['2026-09-14', 8.0, 'pending', 'assets/studio-desk.jpg', [
    'Orientation with MIS software development team and repository onboarding.',
    'Configured local PostgreSQL database and tested internal asset portal endpoints.',
  ]],
  ['2026-09-15', 8.0, 'pending', null, [
    'Designed wireframes for internal IT ticket escalation dashboard.',
    'Documented REST API payloads for department inventory sync.',
  ]],
  ['2026-09-17', 8.0, 'pending', null, [
    'Implemented CSV export for MIS monthly hardware audit reports.',
    'Participated in weekly stand-up with MIS department supervisor.',
  ]],
];

export function buildInitialLogs() {
  const logs = [];
  let seq = 1;

  for (const [date, hours, status, imagePath, bullets] of ALIF_RAW_LOGS) {
    logs.push({
      id: `log-${seq++}`,
      userId: 'user-intern-1',
      logDate: date,
      hours,
      taskDescription: bullets.join('\n'),
      imagePath,
      status,
      comment: '',
      createdAt: `${date}T17:15:00Z`,
    });
  }

  for (const [date, hours, status, imagePath, bullets] of AISYAH_RAW_LOGS) {
    logs.push({
      id: `log-${seq++}`,
      userId: 'user-intern-2',
      logDate: date,
      hours,
      taskDescription: bullets.join('\n'),
      imagePath,
      status,
      comment: '',
      createdAt: `${date}T17:15:00Z`,
    });
  }

  return logs;
}
