export interface ProjectItem {
  id: string
  title: string
  focus: string
  year?: string
  stack: string[]
  whatIBuilt: string
  takeaway: string
  repoUrl?: string
  liveUrl?: string
  preview: {
    label: string
    lines: string[]
  }
}

interface StackGroup {
  category: string
  items: string[]
}

interface ExperienceItem {
  id: string
  role: string
  company: string
  dates: string
  location: string
  details: string[]
}

export const SITE_PROFILE = {
  name: 'Sanskar Bhusal',
  wordmark: 'sanskar bhusal',
  role: 'QA Engineer',
  email: 'contact@sanskarbhusal.com.np',
  github: 'https://github.com/sanskarbhusal',
  linkedin: 'https://linkedin.com/in/sanskar--bhusal',
  location: 'Nepal',
} as const

export const EXPERIENCE: ExperienceItem[] = [
  {
    id: 'recruitable-ats',
    role: 'Quality Assurance Engineer',
    company: 'Recruitable ATS',
    dates: 'Aug 2026 — Present',
    location: 'Lalitpur District, Nepal · On-site',
    details: ['Full-time QA role on an applicant tracking system.'],
  },
  {
    id: 'nandi-solutions',
    role: 'Quality Assurance Intern',
    company: 'Nandi Solutions',
    dates: 'Jun 2026 — Aug 2026',
    location: 'Kathmandu, Bagmati, Nepal · On-site',
    details: ['Worked on sanity, smoke, and flow testing alongside test automation.'],
  },
  {
    id: 'bajra-technologies',
    role: 'QA Trainee',
    company: 'Bajra Technologies',
    dates: 'Nov 2025 — Jan 2026',
    location: 'Kathmandu District, Nepal · On-site',
    details: ['Explored QA tooling including JMeter and Appium.'],
  },
]

export const EDUCATION = {
  institution: 'Pokhara University',
  qualification: 'Bachelor of Engineering (BE), Computer Engineering',
  dates: 'Sep 2021 — Oct 2025',
  description:
    'I explored embedded programming, databases, and desktop applications before focusing on web development and software quality.',
} as const

export const PROJECTS: ProjectItem[] = [
  {
    id: 'jmessenger',
    title: 'JMessenger',
    focus: 'Desktop-to-web chat application',
    stack: ['Java', 'Web development'],
    whatIBuilt:
      'JMessenger grew from a Java desktop chat application into a web project. I released the desktop version under the GPL v3.0 license and iterated on the web interface.',
    takeaway:
      'I refactored the web layout to work across screen sizes and explored how AI-assisted replies could fit into the interface.',
    repoUrl: 'https://github.com/sanskarbhusal/jmessenger_web',
    liveUrl: 'https://chat.sanskarbhusal.com.np',
    preview: {
      label: 'Chat application',
      lines: ['Java desktop version', 'Responsive web interface', 'GPL v3.0 desktop release'],
    },
  },
  {
    id: 'tcp-server-testing',
    title: 'TCP Authentication Server Testing Tool',
    focus: 'Java concurrency experiment',
    stack: ['Java', 'TCP'],
    whatIBuilt:
      'I built a Java tool to observe how a multithreaded TCP authentication server responded to concurrent requests.',
    takeaway:
      'The tool counted successful responses and stopped at the first server error. I used it to explore server behavior under concurrent activity.',
    preview: {
      label: 'Concurrency experiment',
      lines: ['Concurrent requests', 'Successful responses counted', 'Stop on server error'],
    },
  },
  {
    id: 'armbian-tv-box',
    title: 'Linux on an Android TV Box',
    focus: 'Linux and hardware experiment',
    stack: ['Linux', 'Armbian'],
    whatIBuilt:
      'I repurposed an Android TV box with an RK3229 processor and 1 GB of RAM to explore running an Armbian server image.',
    takeaway:
      'The experiment let me explore whether inexpensive hardware could support a small, self-hosted environment for testing side projects.',
    preview: {
      label: 'Linux and hardware',
      lines: ['RK3229 processor', '1 GB RAM', 'Armbian server image'],
    },
  },
  {
    id: 'number-guessing',
    title: 'Number Guessing Game',
    focus: 'Early web development project',
    stack: [],
    whatIBuilt:
      'I built a browser game where the player tries to guess a number. It was one of my early web development projects.',
    takeaway:
      'The game gave me practice building a small interactive experience and taking it from local development to a deployed site.',
    liveUrl: 'https://game.sanskarbhusal.com.np',
    preview: {
      label: 'Browser game',
      lines: ['Interactive guessing game', 'Published as a web project'],
    },
  },
  {
    id: 'clarity',
    title: 'Clarity',
    focus: 'Full-stack expense tracker',
    year: '2025',
    stack: ['React', 'Tailwind', 'Node.js', 'Express', 'PostgreSQL'],
    whatIBuilt:
      'A personal expense tracker with authenticated accounts, categorized entries, and balance summaries backed by PostgreSQL.',
    takeaway:
      'The main testing concerns are decimal precision, invalid amounts, account isolation, and consistent database state during regressions.',
    repoUrl: 'https://github.com/sanskarbhusal/clarity',
    liveUrl: 'https://clarity.sanskarbhusal.com.np',
    preview: {
      label: 'Expense tracker',
      lines: ['Decimal precision', 'Input validation', 'Account isolation'],
    },
  },
  {
    id: 'space-invaders',
    title: 'Space Invaders',
    focus: 'Browser arcade game',
    year: '2025',
    stack: ['HTML', 'CSS', 'JavaScript'],
    whatIBuilt:
      'I built a browser version of Space Invaders in plain JavaScript with enemy movement, collision detection, and score tracking.',
    takeaway:
      'Collision boundaries, changes in frame rate, and keyboard input after focus loss are the most useful scenarios to check.',
    repoUrl:
      'https://git.bajratechnologies.com/j-25-11/J-25-11-QA/sanskar-bhusal/space-invader',
    liveUrl:
      'https://j-25-11.pages.bajratechnologies.com/J-25-11-QA/sanskar-bhusal/space-invader/',
    preview: {
      label: 'Game mechanics',
      lines: ['Collision detection', 'Frame timing', 'Keyboard input'],
    },
  },
  {
    id: 'bash-address-book',
    title: 'Bash Address Book',
    focus: 'Command-line utility',
    year: '2025',
    stack: ['Linux', 'Bash'],
    whatIBuilt:
      'I built a terminal address book for adding, finding, editing, and deleting contacts in a local file.',
    takeaway:
      'Input validation, reliable file updates, and predictable exit codes are the important checks for this small command-line tool.',
    repoUrl: 'https://git.bajratechnologies.com/j-25-11/J-25-11-QA/sanskar-bhusal/address-book',
    preview: {
      label: 'Command-line utility',
      lines: ['Contact records', 'File updates', 'Exit codes'],
    },
  },
  {
    id: 'figma-design-challenge',
    title: 'Figma Design Challenge',
    focus: 'HTML and CSS implementation',
    stack: ['HTML', 'CSS', 'Figma'],
    whatIBuilt:
      'I translated a provided Figma design into a web page using plain HTML and CSS.',
    takeaway:
      'The challenge gave me practice matching the spacing, typography, and layout of a design in the browser.',
    repoUrl: 'https://github.com/sanskarbhusal/design-challenge',
    liveUrl: 'https://design-challenge.sanskarbhusal.com.np',
    preview: {
      label: 'Design implementation',
      lines: ['Figma reference', 'HTML structure', 'CSS layout and typography'],
    },
  },
]

export const STACK_GROUPS: StackGroup[] = [
  {
    category: 'Testing & QA',
    items: ['Sanity Testing', 'Smoke Testing', 'Flow Testing', 'Test Automation', 'JMeter', 'Appium'],
  },
  {
    category: 'Development',
    items: ['TypeScript', 'JavaScript', 'Java', 'HTML', 'CSS', 'Git'],
  },
  {
    category: 'Systems & Interests',
    items: ['Linux', 'Armbian', 'Bash Scripting', 'TCP-based Systems', 'Open-source Software'],
  },
]
