
import {
  LayoutDashboard,
  FileText,
  BriefcaseBusiness,
  Users,
  Settings,
  Brain
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Resumes", icon: FileText },
  { name: "Job Descriptions", icon: BriefcaseBusiness },
  { name: "Candidates", icon: Users },
];

export default function Sidebar() {
  return (
    <aside className="w-64 min-h-screen bg-slate-950 text-white p-6">
      <div className="flex items-center gap-3 mb-12">
        <div className="bg-blue-600 p-2 rounded-lg">
          <Brain size={24} />
        </div>
        <h1 className="text-2xl font-bold">SmartMatch</h1>
      </div>

      <p className="text-xs text-slate-500 uppercase mb-4">
        Workspace
      </p>

      <nav className="space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.name}
              className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer ${
                item.name === "Dashboard"
                  ? "bg-blue-600"
                  : "text-slate-400 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon size={20} />
              <span>{item.name}</span>
            </div>
          );
        })}
      </nav>

      <div className="absolute bottom-6 left-6 flex items-center gap-3 text-slate-400">
        <Settings size={20} />
        <span>Settings</span>
      </div>
    </aside>
  );
}
