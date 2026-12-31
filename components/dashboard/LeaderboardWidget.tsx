"use client";

import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy } from "lucide-react";

import { useTeamPerformance } from "@/hooks/useTeamPerformance";

interface Performer {
  _id: string;
  name: string;
  avatar?: string;
  delivered: number;
  completedCount: number;
}

export function LeaderboardWidget() {
  const { data, isLoading, isError } = useTeamPerformance();
  const leaders = ((data as Performer[] | undefined) ?? []).filter((m) => m.completedCount > 0).slice(0, 5);

  const medalColors = [
    "from-amber-400 to-amber-600",
    "from-slate-300 to-slate-400",
    "from-orange-400 to-orange-600",
  ];

  return (
    <Card className="glass-card overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-black tracking-tight flex items-center space-x-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>Top Performers</span>
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {leaders.length === 0 ? (
          <p className="text-white/20 text-sm font-medium text-center py-6">
            {isLoading ? "Loading..." : isError ? "Could not be loaded." : "No finished orders yet."}
          </p>
        ) : (
          leaders.map((member, index) => (
            <div
              key={member._id}
              className="flex items-center space-x-3 p-3 rounded-xl hover:bg-white/[0.03] transition-all group"
            >
              {/* Rank / Avatar */}
              <div className="shrink-0 relative">
                {member.avatar ? (
                  <div className="relative w-8 h-8 rounded-lg shadow-lg">
                    <Image src={member.avatar} alt={member.name} fill sizes="32px" className="rounded-lg object-cover" />
                    <div className={`absolute -bottom-1.5 -right-1.5 w-4 h-4 ring-2 ring-card rounded-full flex items-center justify-center text-[9px] font-bold text-white shadow-sm ${index < 3 ? 'bg-gradient-to-br ' + medalColors[index] : 'bg-slate-700'}`}>
                      {index + 1}
                    </div>
                  </div>
                ) : index < 3 ? (
                  <div
                    className={`w-8 h-8 rounded-lg bg-gradient-to-br ${medalColors[index]} flex items-center justify-center shadow-lg`}
                  >
                    <span className="text-white font-black text-xs">{index + 1}</span>
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                    <span className="text-white/30 font-black text-xs">{index + 1}</span>
                  </div>
                )}
              </div>

              {/* Avatar + Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-white/80 truncate group-hover:text-emerald-500 transition-colors">
                  {member.name}
                </p>
                <p className="text-[10px] text-white/20 font-bold">
                  {member.completedCount} finished {member.completedCount === 1 ? "order" : "orders"}
                </p>
              </div>

              {/* Score */}
              <div className="text-right shrink-0">
                <p className="text-sm font-black text-emerald-500">${member.delivered.toLocaleString()}</p>
                <p className="text-[9px] text-white/15 font-bold uppercase tracking-wider">delivered</p>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
