require('dotenv').config();
const ResumeAnalyzer = require('./resumeAnalyzer');

const sampleResume = `
JOHN DOE
john.doe@email.com | (555) 123-4567 | LinkedIn.com/in/johndoe

PROFESSIONAL SUMMARY
Experienced Full-Stack Developer with 5+ years of expertise in building scalable web applications using modern technologies. Strong background in JavaScript, React, Node.js, and cloud infrastructure. Passionate about clean code and mentoring junior developers.

EXPERIENCE
Senior Software Engineer | TechCorp Inc. | January 2022 - Present
- Led development of microservices architecture serving 2M+ daily users
- Mentored team of 5 junior developers, improving code quality by 40%
- Implemented CI/CD pipelines reducing deployment time by 60%
- Technologies: Node.js, React, PostgreSQL, AWS, Docker, Kubernetes

Full-Stack Developer | StartupXYZ | June 2019 - December 2021
- Developed and maintained 10+ full-stack applications using MERN stack
- Optimized database queries improving app performance by 50%
- Collaborated with cross-functional teams of designers and product managers
- Technologies: MongoDB, Express, React, Node.js, Firebase

Junior Developer | WebDev Solutions | July 2018 - May 2019
- Built responsive web applications using HTML, CSS, JavaScript, and React
- Fixed 100+ bugs and completed 50+ feature implementations
- Participated in agile development process and daily stand-ups
- Technologies: JavaScript, React, HTML5, CSS3

EDUCATION
Bachelor of Science in Computer Science | State University | 2018
GPA: 3.8/4.0

SKILLS
- Programming Languages: JavaScript, Python, Java, SQL
- Frontend: React, Vue.js, HTML5, CSS3, Webpack
- Backend: Node.js, Express, Django, RESTful APIs
- Databases: PostgreSQL, MongoDB, Firebase, Redis
- DevOps: Docker, Kubernetes, AWS, CI/CD
- Tools: Git, JIRA, VS Code, Postman

CERTIFICATIONS
- AWS Certified Solutions Architect Associate (2022)
- MongoDB Certified Developer (2021)

PROJECTS
Personal Portfolio: Built with React and Node.js showcasing 10+ projects
Open Source Contributor: Contributed to 5+ popular JavaScript libraries
`;

async function testAnalyzer() {
  try {
    const analyzer = new ResumeAnalyzer(process.env.GEINI_API_KEY);
    
    console.log('Starting Resume Analysis...\n');
    const analysis = await analyzer.analyze(sampleResume);
    
    console.log('Resume Analysis Results:');
    console.log(JSON.stringify(analysis, null, 2));
  } catch (error) {
    console.error('Error:', error.message);
  }
}

testAnalyzer();
