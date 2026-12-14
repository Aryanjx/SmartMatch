
import {
  FileText,
  BriefcaseBusiness,
  Users,
  Target
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import StatCard from "../components/StatCard";
import ResumeUpload from "../components/ResumeUpload";

const stats = [
  {
    title: "Resumes Analyzed",
    value: "0",
    subtitle: "Total resumes processed",
    icon: FileText
  },
  {
    title: "Job Descriptions",
    value: "0",
    subtitle: "Active job descriptions",
    icon: BriefcaseBusiness
  },
  {
    title: "Candidates",
    value: "0",
    subtitle: "Candidates evaluated",
    icon: Users
  },
  {
    title: "Average Match",
    value: "0%",
    subtitle: "Across evaluated candidates",
    icon: Target
  }
];

export default function Dashboard() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />

      <main className="flex-1 p-8">
        <header className="mb-8">
          <p className="text-slate-500 text-sm">Workspace / Overview</p>
          <h1 className="text-3xl font-bold text-slate-900 mt-2">
            Dashboard
          </h1>
          <p className="text-slate-500 mt-2">
            Manage resumes and find the best job matches.
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </section>

        <section className="mt-8 bg-white border border-slate-200 rounded-xl p-8">
          <h2 className="text-xl font-semibold text-slate-900">
            Start Matching
          </h2>

          <p className="text-slate-500 mt-2">
            Upload a candidate resume and provide a job description
            to calculate compatibility.
          </p>

          <div className="grid md:grid-cols-2 gap-6 mt-8">
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center">
              <FileText size={36} className="mx-auto text-blue-600" />
              <h3 className="font-semibold mt-4">Upload Resume</h3>
              <p className="text-sm text-slate-500 mt-2">
                PDF format supported
              </p>
            </div>

            <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center">
              <BriefcaseBusiness size={36} className="mx-auto text-blue-600" />
              <h3 className="font-semibold mt-4">Job Description</h3>
              <p className="text-sm text-slate-500 mt-2">
                Paste the job requirements
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
