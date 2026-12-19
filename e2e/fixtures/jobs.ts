export const linkedin = `Job Roles & Responsibilities
Build and ship end-to-end features across frontend and backend for the company's web products and internal tools
Design APIs, data models and integrations that support content, community and event experiences
Own features from spec to production: implementation, testing, deployment and monitoring
Work directly with founders, content and design teams to turn ideas into shipped product quickly
Improve performance, reliability and developer workflows as the engineering function grows

Ideal Candidate Profile
2-4 years of hands-on software engineering experience at a product company
Strong fundamentals in one modern frontend stack (e.g. React, Next.js, Angular, Vue) and one backend stack (e.g. Node.js, Python, Java, Go)
Shipped full-stack features to real users, with clear ownership of outcomes
Comfortable in a small, fast-moving team where you wear multiple hats
Startup experience (angel/seed through late-stage funded) is a strong plus
Based in or willing to work from Noida (Delhi NCR)

Originally posted on: 28 Sept 2026`;
export const decorated = linkedin
  .split("\n")
  .map((line) => "• 🚀\t" + line.replaceAll(" ", "\u00a0"))
  .join("\r\n");
export const longJob = (linkedin + "\n").repeat(22);
export const empty = "";
export const short = "1234567890";
export const skills = "C++, C#, .NET and CI/CD";
export const resume =
  "Sample Developer\nSoftware Engineer\nExperience\n" +
  "Built React and Node.js APIs for 500 users.\n".repeat(7) +
  "Automated deployments with Docker and CI/CD.";
