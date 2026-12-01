import fs from "node:fs";

const src = fs.readFileSync("js/jobs.js", "utf8") + "\nglobalThis.J = JOBS;";
eval(src);

if (!Array.isArray(J) || J.length === 0) throw new Error("No jobs defined");
for (const j of J) {
  for (const k of ["id", "title", "company", "county", "category", "description"]) {
    if (!j[k]) throw new Error(`Job ${j.id} missing field: ${k}`);
  }
  if (!j.email && !j.url) throw new Error(`Job ${j.id} needs an application email or website URL`);
  if (!["Casual", "Corporate", "Government", "NGO", "Internship"].includes(j.category)) {
    throw new Error(`Job ${j.id} has unknown category: ${j.category}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(j.posted)) throw new Error(`Job ${j.id} has bad posted date: ${j.posted}`);
  if (j.deadline && !/^\d{4}-\d{2}-\d{2}$/.test(j.deadline)) throw new Error(`Job ${j.id} has bad deadline: ${j.deadline}`);
  if (j.url && !/^https:\/\//.test(j.url)) throw new Error(`Job ${j.id} url must be https`);
}
const ids = new Set(J.map(j => j.id));
if (ids.size !== J.length) throw new Error("Duplicate job ids");

const cats = {};
for (const j of J) cats[j.category] = (cats[j.category] || 0) + 1;
console.log(`OK: ${J.length} job listings validated`, JSON.stringify(cats));
