import bajraLogo from '../assets/employers/bajra.png'
import nandiLogo from '../assets/employers/nandi.png'
import recruitableLogo from '../assets/employers/recruitable.jpeg'

export interface ProjectItem {
  id: string
  title: string
  focus: string
  year?: string
  stack: string[]
  details: { heading: string; text: string }[]
  repoUrl?: string
  liveUrl?: string
}

interface StackGroup {
  category: string
  items: string[]
}

interface ExperienceItem {
  id: string
  role: string
  company: string
  companyLogo: string
  dates: string
  location: string
  details: string[]
}

export const SITE_PROFILE = {
  name: 'Sanskar Bhusal',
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
    companyLogo: recruitableLogo,
    dates: 'Aug 2026 — Present',
    location: 'Lalitpur District, Nepal · On-site',
    details: ['I work full time on quality assurance for an applicant tracking system.'],
  },
  {
    id: 'nandi-solutions',
    role: 'Quality Assurance Intern',
    company: 'Nandi Solutions',
    companyLogo: nandiLogo,
    dates: 'Jun 2026 — Aug 2026',
    location: 'Kathmandu, Bagmati, Nepal · On-site',
    details: ['I ran smoke and sanity checks, tested user flows, and worked on test automation.'],
  },
  {
    id: 'bajra-technologies',
    role: 'QA Trainee',
    company: 'Bajra Technologies',
    companyLogo: bajraLogo,
    dates: 'Nov 2025 — Jan 2026',
    location: 'Kathmandu District, Nepal · On-site',
    details: ['I spent part of my QA training getting familiar with JMeter and Appium.'],
  },
]

export const EDUCATION = {
  institution: 'Pokhara University',
  qualification: 'Bachelor of Engineering (BE), Computer Engineering',
  dates: 'Sep 2021 — Oct 2025',
  description:
    'I studied embedded programming and databases and explored desktop applications. That background gave me more places to look when I started testing web software.',
} as const

export const PROJECTS: ProjectItem[] = [
  {
    id: 'jmessenger',
    title: 'JMessenger',
    focus: 'A Java chat app moved to the web',
    stack: ['Java', 'Web development'],
    details: [
      {
        heading: 'It started on the desktop',
        text: 'I released the Java chat client under GPL v3.0, then took the interface to the browser.',
      },
      {
        heading: 'The chat window had to shrink',
        text: 'I reworked the layout for different screen sizes and explored where AI-assisted replies could fit in a conversation.',
      },
    ],
    repoUrl: 'https://github.com/sanskarbhusal/jmessenger_web',
    liveUrl: 'https://chat.sanskarbhusal.com.np',
  },
  {
    id: 'tcp-server-testing',
    title: 'TCP Authentication Server Testing Tool',
    focus: 'Checking what happens when requests overlap',
    stack: ['Java', 'TCP'],
    details: [
      {
        heading: 'What if the requests arrive together?',
        text: 'I wrote a Java tool to watch how a multithreaded TCP authentication server handled concurrent requests.',
      },
      {
        heading: 'The first error ends the run',
        text: 'The tool counts successful responses until the server reports an error. That gave me a clear point to stop and inspect the behavior.',
      },
    ],
  },
  {
    id: 'armbian-tv-box',
    title: 'Linux on an Android TV Box',
    focus: 'Trying to host a test server on 1 GB of RAM',
    stack: ['Linux', 'Armbian'],
    details: [
      {
        heading: 'The hardware was a TV box',
        text: 'It had an RK3229 processor and 1 GB of RAM. I tried running an Armbian server image on it.',
      },
      {
        heading: 'I wanted somewhere to test side projects',
        text: 'The experiment started with a practical question. Could a device that small serve as a self-hosted test environment?',
      },
    ],
  },
  {
    id: 'number-guessing',
    title: 'Number Guessing Game',
    focus: 'An early browser game I published',
    stack: [],
    details: [
      {
        heading: 'One input, one guess',
        text: 'I built a small game around a simple interaction. Enter a number and the page responds to your guess.',
      },
      {
        heading: 'Getting it off my machine',
        text: 'It was an early chance to take a browser project all the way from local development to a live site.',
      },
    ],
    liveUrl: 'https://game.sanskarbhusal.com.np',
  },
  {
    id: 'clarity',
    title: 'Clarity',
    focus: 'Expense tracking with separate accounts',
    year: '2025',
    stack: ['React', 'Tailwind', 'Node.js', 'Express', 'PostgreSQL'],
    details: [
      {
        heading: 'The balance starts with the entries',
        text: 'Clarity lets people sign in, categorize expenses, and see balance summaries from records stored in PostgreSQL.',
      },
      {
        heading: 'Cents and account boundaries',
        text: 'I’d check that cents stay exact, a rejected amount leaves the balance alone, and each account can see only its own entries.',
      },
    ],
    repoUrl: 'https://github.com/sanskarbhusal/clarity',
    liveUrl: 'https://clarity.sanskarbhusal.com.np',
  },
  {
    id: 'space-invaders',
    title: 'Space Invaders',
    focus: 'Keyboard controls, collisions, and scoring',
    year: '2025',
    stack: ['HTML', 'CSS', 'JavaScript'],
    details: [
      {
        heading: 'The game runs in plain JavaScript',
        text: 'I built enemy movement, hit detection, and a score counter for the browser.',
      },
      {
        heading: 'When a hit barely counts',
        text: 'I’d try collisions at the edges, then see how the game responds when the frame rate changes or the page loses keyboard focus.',
      },
    ],
    repoUrl:
      'https://git.bajratechnologies.com/j-25-11/J-25-11-QA/sanskar-bhusal/space-invader',
    liveUrl:
      'https://j-25-11.pages.bajratechnologies.com/J-25-11-QA/sanskar-bhusal/space-invader/',
  },
  {
    id: 'bash-address-book',
    title: 'Bash Address Book',
    focus: 'Editing contacts from the terminal',
    year: '2025',
    stack: ['Linux', 'Bash'],
    details: [
      {
        heading: 'The contacts live in a file',
        text: 'I wrote a Bash tool to add, find, edit, and delete them from the terminal.',
      },
      {
        heading: 'What does the command leave behind?',
        text: 'I’d check the exit code and the file after both a valid edit and a malformed input.',
      },
    ],
    repoUrl: 'https://git.bajratechnologies.com/j-25-11/J-25-11-QA/sanskar-bhusal/address-book',
  },
  {
    id: 'figma-design-challenge',
    title: 'Figma Design Challenge',
    focus: 'Turning a Figma design into HTML and CSS',
    stack: ['HTML', 'CSS', 'Figma'],
    details: [
      {
        heading: 'Taking the design into the browser',
        text: 'I built the page in plain HTML and CSS using the Figma file as the reference.',
      },
      {
        heading: 'The spaces matter as much as the type',
        text: 'I paid attention to how the browser rendered the spacing, typography, and page layout compared with the design.',
      },
    ],
    repoUrl: 'https://github.com/sanskarbhusal/design-challenge',
    liveUrl: 'https://design-challenge.sanskarbhusal.com.np',
  },
]

export const STACK_GROUPS: StackGroup[] = [
  {
    category: 'Checking behavior',
    items: ['Sanity Testing', 'Smoke Testing', 'Flow Testing', 'Test Automation', 'JMeter', 'Appium'],
  },
  {
    category: 'Writing software',
    items: ['TypeScript', 'JavaScript', 'Java', 'HTML', 'CSS', 'Git'],
  },
  {
    category: 'Working with systems',
    items: ['Linux', 'Armbian', 'Bash Scripting', 'TCP-based Systems', 'Open-source Software'],
  },
]
