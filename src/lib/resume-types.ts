export type ParsedResume = {
  name: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  track: "technical" | "non-technical" | "creative" | "business" | "other";
  job_family: string;
  target_roles: string[];
  level: string;
  skills: string[];
  experience: { title: string; details: string }[];
  education: string[];
  certifications: string[];
};

const str = { type: "string" };
export const parsedResumeSchema = {
  type: "object",
  additionalProperties: false,
  required: ["name","email","phone","location","summary","track","job_family","target_roles","level","skills","experience","education","certifications"],
  properties: {
    name: str, email: str, phone: str, location: str, summary: str,
    track: { type: "string", enum: ["technical","non-technical","creative","business","other"] },
    job_family: str,
    target_roles: { type: "array", items: str },
    level: str,
    skills: { type: "array", items: str },
    experience: { type: "array", items: { type: "object", additionalProperties: false, required: ["title","details"], properties: { title: str, details: str } } },
    education: { type: "array", items: str },
    certifications: { type: "array", items: str },
  },
} as const;
