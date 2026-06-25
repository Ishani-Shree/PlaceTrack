// Mock data services for the Placement Management System

// Types
export type Student = {
  id: string;
  name: string;
  email: string;
  phone: string;
  degree: string;
  major: string;
  graduationYear: number;
  gpa: number;
  skills: string[];
  resumeUrl?: string;
  avatar?: string;
  status: 'active' | 'inactive';
};

export type Company = {
  id: string;
  name: string;
  industry: string;
  location: string;
  website: string;
  description: string;
  logo?: string;
  contactPerson: {
    name: string;
    email: string;
    phone: string;
    position: string;
  };
  status: 'active' | 'inactive';
};

export type JobRole = {
  id: string;
  title: string;
  description: string;
  requirements: string[];
  salary: {
    min: number;
    max: number;
    currency: string;
  };
  location: string;
  type: 'full-time' | 'part-time' | 'internship' | 'contract';
};

export type PlacementEvent = {
  id: string;
  title: string;
  companyId: string;
  date: string; // ISO date string
  location: string;
  description: string;
  jobRoles: JobRole[];
  status: 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
  registrationDeadline: string; // ISO date string
  eligibility: {
    minGpa: number;
    degrees: string[];
    majors: string[];
    graduationYears: number[];
  };
};

export type Application = {
  id: string;
  studentId: string;
  eventId: string;
  jobRoleId: string;
  date: string; // ISO date string
  status: 'pending' | 'reviewing' | 'interview' | 'selected' | 'rejected';
  notes?: string;
};

// Mock data
export const students: Student[] = [
  {
    id: '1',
    name: 'John Doe',
    email: 'john.doe@example.com',
    phone: '123-456-7890',
    degree: 'Bachelor of Science',
    major: 'Computer Science',
    graduationYear: 2024,
    gpa: 3.8,
    skills: ['Java', 'Python', 'React', 'Node.js'],
    resumeUrl: '#',
    avatar: 'https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    status: 'active',
  },
  {
    id: '2',
    name: 'Jane Smith',
    email: 'jane.smith@example.com',
    phone: '987-654-3210',
    degree: 'Bachelor of Engineering',
    major: 'Electrical Engineering',
    graduationYear: 2023,
    gpa: 3.6,
    skills: ['Circuit Design', 'MATLAB', 'PCB Design'],
    resumeUrl: '#',
    avatar: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    status: 'active',
  },
  {
    id: '3',
    name: 'Michael Johnson',
    email: 'michael.johnson@example.com',
    phone: '555-123-4567',
    degree: 'Master of Business Administration',
    major: 'Finance',
    graduationYear: 2023,
    gpa: 3.9,
    skills: ['Financial Analysis', 'Data Analytics', 'Project Management'],
    resumeUrl: '#',
    avatar: 'https://images.pexels.com/photos/220453/pexels-photo-220453.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    status: 'active',
  },
  {
    id: '4',
    name: 'Emily Davis',
    email: 'emily.davis@example.com',
    phone: '555-987-6543',
    degree: 'Bachelor of Technology',
    major: 'Information Technology',
    graduationYear: 2024,
    gpa: 3.7,
    skills: ['JavaScript', 'React', 'Angular', 'Node.js'],
    resumeUrl: '#',
    avatar: 'https://images.pexels.com/photos/774909/pexels-photo-774909.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    status: 'active',
  },
  {
    id: '5',
    name: 'David Brown',
    email: 'david.brown@example.com',
    phone: '555-567-8901',
    degree: 'Bachelor of Science',
    major: 'Data Science',
    graduationYear: 2025,
    gpa: 3.5,
    skills: ['Python', 'R', 'Machine Learning', 'SQL'],
    resumeUrl: '#',
    avatar: 'https://images.pexels.com/photos/91227/pexels-photo-91227.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    status: 'inactive',
  }
];

export const companies: Company[] = [
  {
    id: '1',
    name: 'TechCorp',
    industry: 'Information Technology',
    location: 'San Francisco, CA',
    website: 'https://techcorp-example.com',
    description: 'A leading technology company specializing in software development and IT services.',
    logo: 'https://images.pexels.com/photos/2312369/pexels-photo-2312369.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    contactPerson: {
      name: 'Robert Williams',
      email: 'robert.williams@techcorp-example.com',
      phone: '415-555-1234',
      position: 'Recruitment Manager',
    },
    status: 'active',
  },
  {
    id: '2',
    name: 'Global Finance',
    industry: 'Banking & Finance',
    location: 'New York, NY',
    website: 'https://globalfinance-example.com',
    description: 'A multinational financial services company offering banking, investment, and advisory services.',
    logo: 'https://images.pexels.com/photos/936722/pexels-photo-936722.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    contactPerson: {
      name: 'Sarah Johnson',
      email: 'sarah.johnson@globalfinance-example.com',
      phone: '212-555-6789',
      position: 'HR Director',
    },
    status: 'active',
  },
  {
    id: '3',
    name: 'EcoSolutions',
    industry: 'Environmental Services',
    location: 'Seattle, WA',
    website: 'https://ecosolutions-example.com',
    description: 'A company focused on sustainable solutions and green technologies for environmental conservation.',
    logo: 'https://images.pexels.com/photos/1072824/pexels-photo-1072824.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    contactPerson: {
      name: 'Mark Thompson',
      email: 'mark.thompson@ecosolutions-example.com',
      phone: '206-555-4321',
      position: 'Talent Acquisition Specialist',
    },
    status: 'active',
  },
  {
    id: '4',
    name: 'Innovate Design',
    industry: 'Design & Media',
    location: 'Los Angeles, CA',
    website: 'https://innovatedesign-example.com',
    description: 'A creative design agency working on branding, advertising, and digital media solutions.',
    logo: 'https://images.pexels.com/photos/7173026/pexels-photo-7173026.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940',
    contactPerson: {
      name: 'Jennifer Lee',
      email: 'jennifer.lee@innovatedesign-example.com',
      phone: '310-555-8765',
      position: 'Recruitment Lead',
    },
    status: 'inactive',
  }
];

export const jobRoles: JobRole[] = [
  {
    id: '1',
    title: 'Software Developer',
    description: 'Develop, test, and maintain software applications.',
    requirements: ['Bachelor\'s degree in CS or related field', 'Experience with JavaScript', 'Knowledge of React'],
    salary: {
      min: 70000,
      max: 100000,
      currency: 'USD'
    },
    location: 'San Francisco, CA',
    type: 'full-time',
  },
  {
    id: '2',
    title: 'Data Analyst',
    description: 'Analyze data to identify trends and insights for business decision-making.',
    requirements: ['Bachelor\'s degree in Statistics or related field', 'Experience with SQL', 'Knowledge of Python or R'],
    salary: {
      min: 65000,
      max: 85000,
      currency: 'USD'
    },
    location: 'New York, NY',
    type: 'full-time',
  },
  {
    id: '3',
    title: 'UX/UI Designer',
    description: 'Design user interfaces and experiences for digital products.',
    requirements: ['Bachelor\'s degree in Design or related field', 'Experience with design tools', 'Portfolio of design work'],
    salary: {
      min: 60000,
      max: 90000,
      currency: 'USD'
    },
    location: 'Los Angeles, CA',
    type: 'full-time',
  },
  {
    id: '4',
    title: 'Marketing Intern',
    description: 'Assist in marketing campaigns and social media management.',
    requirements: ['Enrolled in a Marketing or related program', 'Knowledge of social media platforms', 'Strong communication skills'],
    salary: {
      min: 15,
      max: 25,
      currency: 'USD/hr'
    },
    location: 'Remote',
    type: 'internship',
  },
  {
    id: '5',
    title: 'Financial Analyst',
    description: 'Analyze financial data and prepare reports for decision-making.',
    requirements: ['Bachelor\'s degree in Finance or related field', 'Experience with financial modeling', 'Knowledge of Excel'],
    salary: {
      min: 75000,
      max: 95000,
      currency: 'USD'
    },
    location: 'New York, NY',
    type: 'full-time',
  }
];

export const placementEvents: PlacementEvent[] = [
  {
    id: '1',
    title: 'TechCorp Summer Hiring',
    companyId: '1',
    date: '2025-05-15T10:00:00Z',
    location: 'Virtual',
    description: 'TechCorp is hiring Software Developers and Data Analysts for their summer 2025 batch.',
    jobRoles: [jobRoles[0], jobRoles[1]],
    status: 'upcoming',
    registrationDeadline: '2025-05-01T23:59:59Z',
    eligibility: {
      minGpa: 3.5,
      degrees: ['Bachelor of Science', 'Bachelor of Technology'],
      majors: ['Computer Science', 'Information Technology', 'Data Science'],
      graduationYears: [2025, 2026],
    },
  },
  {
    id: '2',
    title: 'Global Finance Recruitment Drive',
    companyId: '2',
    date: '2025-03-20T09:00:00Z',
    location: 'Campus Auditorium',
    description: 'Global Finance is looking for Financial Analysts and Data Analysts for their graduate program.',
    jobRoles: [jobRoles[1], jobRoles[4]],
    status: 'upcoming',
    registrationDeadline: '2025-03-10T23:59:59Z',
    eligibility: {
      minGpa: 3.7,
      degrees: ['Bachelor of Science', 'Master of Business Administration'],
      majors: ['Finance', 'Economics', 'Business Administration', 'Data Science'],
      graduationYears: [2025],
    },
  },
  {
    id: '3',
    title: 'Innovate Design Internship Fair',
    companyId: '4',
    date: '2025-02-10T13:00:00Z',
    location: 'Design Department, Room 203',
    description: 'Innovate Design is offering internship opportunities for creative students.',
    jobRoles: [jobRoles[2], jobRoles[3]],
    status: 'completed',
    registrationDeadline: '2025-02-01T23:59:59Z',
    eligibility: {
      minGpa: 3.0,
      degrees: ['Bachelor of Arts', 'Bachelor of Fine Arts', 'Bachelor of Design'],
      majors: ['Graphic Design', 'Media Arts', 'Marketing', 'Communications'],
      graduationYears: [2025, 2026, 2027],
    },
  }
];

export const applications: Application[] = [
  {
    id: '1',
    studentId: '1',
    eventId: '1',
    jobRoleId: '1',
    date: '2025-04-15T14:30:00Z',
    status: 'pending',
    notes: 'Strong candidate with relevant skills',
  },
  {
    id: '2',
    studentId: '2',
    eventId: '2',
    jobRoleId: '4',
    date: '2025-03-05T09:45:00Z',
    status: 'reviewing',
    notes: 'Excellent academic record, needs more practical experience',
  },
  {
    id: '3',
    studentId: '3',
    eventId: '2',
    jobRoleId: '5',
    date: '2025-03-06T11:20:00Z',
    status: 'interview',
    notes: 'Interview scheduled for March 25th',
  },
  {
    id: '4',
    studentId: '4',
    eventId: '1',
    jobRoleId: '1',
    date: '2025-04-16T16:15:00Z',
    status: 'pending',
    notes: 'Good technical skills, follow up needed',
  },
  {
    id: '5',
    studentId: '5',
    eventId: '1',
    jobRoleId: '2',
    date: '2025-04-17T10:10:00Z',
    status: 'rejected',
    notes: 'Does not meet minimum GPA requirement',
  },
  {
    id: '6',
    studentId: '1',
    eventId: '3',
    jobRoleId: '3',
    date: '2025-01-29T13:25:00Z',
    status: 'selected',
    notes: 'Offered internship position',
  }
];

// Helper functions for data retrieval and manipulation

// Students
export const getStudents = (filter?: Partial<Student>) => {
  if (!filter) return students;
  
  return students.filter(student => {
    return Object.entries(filter).every(([key, value]) => {
      if (key === 'skills' && Array.isArray(value)) {
        return value.every(skill => student.skills.includes(skill));
      }
      return student[key as keyof Student] === value;
    });
  });
};

export const getStudentById = (id: string) => {
  return students.find(student => student.id === id);
};

// Companies
export const getCompanies = (filter?: Partial<Company>) => {
  if (!filter) return companies;
  
  return companies.filter(company => {
    return Object.entries(filter).every(([key, value]) => {
      if (key === 'contactPerson') {
        const contactFilter = value as Partial<Company['contactPerson']>;
        return Object.entries(contactFilter).every(
          ([contactKey, contactValue]) => 
            company.contactPerson[contactKey as keyof Company['contactPerson']] === contactValue
        );
      }
      return company[key as keyof Company] === value;
    });
  });
};

export const getCompanyById = (id: string) => {
  return companies.find(company => company.id === id);
};

// Events
export const getEvents = (filter?: Partial<PlacementEvent>) => {
  if (!filter) return placementEvents;
  
  return placementEvents.filter(event => {
    return Object.entries(filter).every(([key, value]) => {
      if (key === 'jobRoles' && Array.isArray(value)) {
        const jobRoleIds = (value as JobRole[]).map(job => job.id);
        return event.jobRoles.some(job => jobRoleIds.includes(job.id));
      }
      
      if (key === 'eligibility' && typeof value === 'object') {
        const eligibilityFilter = value as Partial<PlacementEvent['eligibility']>;
        return Object.entries(eligibilityFilter).every(
          ([eligibilityKey, eligibilityValue]) => {
            if (eligibilityKey === 'degrees' && Array.isArray(eligibilityValue)) {
              return eligibilityValue.some(degree => 
                event.eligibility.degrees.includes(degree as string)
              );
            }
            if (eligibilityKey === 'majors' && Array.isArray(eligibilityValue)) {
              return eligibilityValue.some(major => 
                event.eligibility.majors.includes(major as string)
              );
            }
            if (eligibilityKey === 'graduationYears' && Array.isArray(eligibilityValue)) {
              return eligibilityValue.some(year => 
                event.eligibility.graduationYears.includes(year as number)
              );
            }
            return event.eligibility[eligibilityKey as keyof PlacementEvent['eligibility']] === eligibilityValue;
          }
        );
      }
      
      return event[key as keyof PlacementEvent] === value;
    });
  });
};

export const getEventById = (id: string) => {
  return placementEvents.find(event => event.id === id);
};

// Applications
export const getApplications = (filter?: Partial<Application>) => {
  if (!filter) return applications;
  
  return applications.filter(application => {
    return Object.entries(filter).every(([key, value]) => {
      return application[key as keyof Application] === value;
    });
  });
};

export const getApplicationById = (id: string) => {
  return applications.find(application => application.id === id);
};

export const getApplicationsForStudent = (studentId: string) => {
  return applications.filter(application => application.studentId === studentId);
};

export const getApplicationsForEvent = (eventId: string) => {
  return applications.filter(application => application.eventId === eventId);
};

// Dashboard statistics
export const getDashboardStats = () => {
  return {
    totalStudents: students.filter(s => s.status === 'active').length,
    totalCompanies: companies.filter(c => c.status === 'active').length,
    upcomingEvents: placementEvents.filter(e => e.status === 'upcoming').length,
    pendingApplications: applications.filter(a => a.status === 'pending').length,
    selectedStudents: applications.filter(a => a.status === 'selected').length,
    
    applicationStatusBreakdown: [
      { name: 'Pending', value: applications.filter(a => a.status === 'pending').length },
      { name: 'Reviewing', value: applications.filter(a => a.status === 'reviewing').length },
      { name: 'Interview', value: applications.filter(a => a.status === 'interview').length },
      { name: 'Selected', value: applications.filter(a => a.status === 'selected').length },
      { name: 'Rejected', value: applications.filter(a => a.status === 'rejected').length },
    ],
    
    companyParticipation: companies
      .filter(c => c.status === 'active')
      .map(company => ({
        name: company.name,
        events: placementEvents.filter(e => e.companyId === company.id).length,
      })),
    
    recentEvents: placementEvents
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5),
    
    placementsByMajor: [
      { name: 'Computer Science', value: 12 },
      { name: 'Information Technology', value: 8 },
      { name: 'Electrical Engineering', value: 6 },
      { name: 'Finance', value: 5 },
      { name: 'Data Science', value: 4 },
    ],
  };
};