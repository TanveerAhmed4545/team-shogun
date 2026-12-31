"use client";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useSession } from "next-auth/react";
import Swal from "sweetalert2";
import { getTimeLeft, autoPriority } from "@/lib/utils/project";
import { useProjects, useUpdateProjectStatus, type Project } from "@/hooks/useProjects";

const statusStyles: Record<string, string> = {
  Pending: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  WIP: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  Revision: "bg-rose-500/10 text-rose-500 border-rose-500/20",
  Delivered: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  Completed: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  Cancelled: "bg-slate-500/10 text-slate-500 border-slate-500/20",
};

const priorityColors: Record<string, string> = {
  Green: "bg-emerald-500",
  Yellow: "bg-amber-500",
  Red: "bg-rose-500",
};

const statusFlow = ["Pending", "WIP", "Revision", "Delivered", "Completed"];

const activeStatuses = ["Pending", "WIP", "Revision"];

// Mirrors the server rule: admins, the creator and the assigned developer may change an order
function canEdit(project: Project, user?: { id: string; name: string; role: string }) {
  if (!user) return false;
  if (user.role === "admin" || String(project.createdBy) === user.id) return true;
  const developerId = project.developer?.id;
  if (developerId) return String(developerId._id || developerId) === user.id;
  return Boolean(project.developer?.name) && project.developer?.name === user.name;
}

function StatusBadge({ project, onAdvance }: { project: Project; onAdvance: ((project: Project, next: string) => void) | null }) {
  const next = statusFlow[statusFlow.indexOf(project.orderStatus) + 1];
  const badge = (
    <Badge
      variant="outline"
      className={`${
        statusStyles[project.orderStatus] || ""
      } font-bold text-[10px] uppercase tracking-wider px-2.5 py-0.5 rounded-full`}
    >
      {project.orderStatus}
    </Badge>
  );
  if (!onAdvance) return badge;
  return (
    <button
      onClick={() => onAdvance(project, next)}
      className="cursor-pointer text-left hover:opacity-80 transition-opacity"
      title={`Move to ${next}`}
    >
      {badge}
    </button>
  );
}

export function ProjectTable() {
  const { data: session } = useSession();
  const { data: allProjects = [], isLoading: loading, isError } = useProjects();
  const updateStatusMutation = useUpdateProjectStatus();
  const projects = allProjects
    .filter((p) => activeStatuses.includes(p.orderStatus))
    .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime())
    .slice(0, 6);
  const emptyText = isError ? "Projects could not be loaded." : "No active projects right now.";

  const advanceStatus = async (project: Project, next: string) => {
    const result = await Swal.fire({
      title: `Move to ${next}?`,
      text: `${project.orderId} is now ${project.orderStatus}.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10b981",
      cancelButtonColor: "#475569",
      confirmButtonText: `Yes, move to ${next}`,
      background: "#0B0F14",
      color: "#fff",
      customClass: { popup: "border border-white/10 rounded-2xl backdrop-blur-xl" },
    });
    if (result.isConfirmed) updateStatusMutation.mutate({ projectId: project._id, status: next });
  };
  const advanceFor = (project: Project) => (canEdit(project, session?.user) ? advanceStatus : null);

  if (loading) {
    return (
      <Card className="glass-card">
        <CardContent className="p-12 flex justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-lg font-black tracking-tight">
          Active Projects
        </CardTitle>
        <Link href="/projects">
          <Button
            variant="ghost"
            size="sm"
            className="text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10 text-xs font-bold"
          >
            View All
            <ArrowUpRight className="w-3 h-3 ml-1" />
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        <div className="hidden sm:block overflow-x-auto">
          <Table>
            <TableHeader>
            <TableRow className="border-white/[0.04] hover:bg-transparent">
              <TableHead className="pl-6 text-[9px] uppercase tracking-[0.2em] font-black text-white/20">
                Client
              </TableHead>
              <TableHead className="text-[9px] uppercase tracking-[0.2em] font-black text-white/20">
                Status
              </TableHead>
              <TableHead className="text-[9px] uppercase tracking-[0.2em] font-black text-white/20">
                Value
              </TableHead>
              <TableHead className="text-[9px] uppercase tracking-[0.2em] font-black text-white/20">
                Time Left
              </TableHead>
              <TableHead className="text-[9px] uppercase tracking-[0.2em] font-black text-white/20">
                Priority
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-12 text-white/20"
                >
                  {emptyText}
                </TableCell>
              </TableRow>
            ) : (
              projects.map((project) => {
                const timeLeft = getTimeLeft(project.deadline, project.orderStatus);
                const priority = autoPriority(project.deadline);
                return (
                  <TableRow
                    key={project._id}
                    className="border-white/[0.03] hover:bg-white/[0.02] transition-colors group"
                  >
                    <TableCell className="pl-6">
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-white/80 group-hover:text-emerald-500 transition-colors">
                          {project.clientName}
                        </span>
                        <span className="text-[10px] text-white/20 font-bold uppercase tracking-widest">
                          {project.orderId}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <StatusBadge project={project} onAdvance={advanceFor(project)} />
                    </TableCell>
                    <TableCell>
                      <span className="font-mono font-bold text-emerald-500 text-sm">
                        ${project.value}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-1.5">
                        <Clock className={`w-3 h-3 ${timeLeft.color}`} />
                        <span
                          className={`text-xs font-bold ${timeLeft.color}`}
                        >
                          {timeLeft.text}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <div
                          className={`w-2 h-2 rounded-full ${
                            priorityColors[priority]
                          }`}
                        />
                        <span className="text-[10px] font-bold text-white/30 uppercase">
                          {priority}
                        </span>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        </div>

        {/* Mobile Stacked Cards */}
        <div className="sm:hidden flex flex-col divide-y divide-white/[0.04]">
          {projects.length === 0 ? (
            <div className="text-center py-12 text-white/20 text-sm">
              {emptyText}
            </div>
          ) : (
            projects.map((project) => {
              const timeLeft = getTimeLeft(project.deadline, project.orderStatus);
              const priority = autoPriority(project.deadline);
              
              return (
                <div key={project._id} className="p-4 space-y-3 hover:bg-white/[0.02] transition-colors">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-sm text-white/90">{project.clientName}</p>
                      <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest mt-0.5">
                        {project.orderId}
                      </p>
                    </div>
                    <span className="font-mono font-black text-emerald-500 text-sm">
                      ${project.value}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <StatusBadge project={project} onAdvance={advanceFor(project)} />

                    <div className="flex items-center space-x-2 bg-white/[0.03] px-2 py-1 rounded-md border border-white/5">
                      <div className={`w-1.5 h-1.5 rounded-full ${priorityColors[priority]}`} />
                      <Clock className={`w-3 h-3 ${timeLeft.color}`} />
                      <span className={`text-[10px] font-bold ${timeLeft.color}`}>
                        {timeLeft.text}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
