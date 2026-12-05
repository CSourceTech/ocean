import type { ParsedResume } from "./resume-types";

export type EmailInput = {
  student: { full_name: string | null; email?: string | null; mobile?: string | null; college?: string | null; goal?: string | null };
  resume: ParsedResume | null;
  contact: { name?: string | null; company?: string | null } | null;
  testNote?: string | undefined;
};

/** Short, direct cold email an HR can read in 20 seconds. */
export function composeOutreachEmail({ student, resume, contact, testNote }: EmailInput) {
  const name = student.full_name || "A candidate";
  const first = contact?.name?.trim().split(/\s+/)[0];
  const role = student.goal || resume?.target_roles?.[0] || "an entry-level role";
  const company = contact?.company?.trim();
  const skills = (resume?.skills ?? []).slice(0, 5);
  const certs = (resume?.certifications ?? []).slice(0, 3);
  const exp = (resume?.experience ?? []).find((e) => e.title)?.title;

  const highlights = [
    skills.length ? `• Skills I use hands-on: ${skills.join(", ")}` : "",
    exp ? `• Experience: ${exp}` : "",
    certs.length ? `• Recently certified: ${certs.join(", ")}` : "",
    student.college ? `• Studying at ${student.college}` : "",
  ].filter(Boolean);

  const subject = `${role} candidate${company ? ` for ${company}` : ""} — ${name}`;
  const lines = [
    `Hi ${first || "there"},`,
    "",
    `I'll keep this short: I'm ${name}, and I'd like to be considered for ${role} openings${company ? ` at ${company}` : ""}.`,
    "",
    ...(highlights.length ? ["Why I could be a quick fit:", ...highlights, ""] : []),
    "My resume is attached (one page). If there's an opening — now or in the next few months — I'd value 10 minutes of your time, or a pointer to the right person.",
    "",
    "Thank you for reading,",
    name,
    [student.mobile, student.email].filter(Boolean).join(" · "),
    ...(testNote ? ["", testNote] : []),
  ];
  return { subject, text: lines.join("\n") };
}
