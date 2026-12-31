import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Project from "@/models/Project";
import User from "@/models/User";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.status !== "active") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const db = await dbConnect();

    if (!db) {
      return NextResponse.json({ message: "Database not connected" }, { status: 503 });
    }

    const totalProjects = await Project.countDocuments();
    const activeOrders = await Project.countDocuments({
      orderStatus: { $in: ["Pending", "WIP", "Revision"] },
    });
    const overdueOrders = await Project.countDocuments({
      orderStatus: { $in: ["Pending", "WIP", "Revision"] },
      deadline: { $lt: new Date() },
    });
    const completedCount = await Project.countDocuments({
      orderStatus: { $in: ["Delivered", "Completed"] },
    });
    const cancelledCount = await Project.countDocuments({
      orderStatus: "Cancelled",
    });

    // Revenue from completed or delivered projects
    const revenueData = await Project.aggregate([
      { $match: { orderStatus: { $in: ["Delivered", "Completed"] } } },
      { $group: { _id: null, totalRevenue: { $sum: "$value" } } },
    ]);
    const revenue = revenueData.length > 0 ? revenueData[0].totalRevenue : 0;

    const totalMembers = await User.countDocuments({
      status: "active",
    });

    const completionRate =
      totalProjects > 0
        ? parseFloat(((completedCount / totalProjects) * 100).toFixed(1))
        : 0;
    const cancelledRate =
      totalProjects > 0
        ? parseFloat(((cancelledCount / totalProjects) * 100).toFixed(1))
        : 0;

    // Status distribution
    const statusCounts = await Project.aggregate([
      { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
    ]);

    const statusColors = {
      Pending: "#FACC15",
      WIP: "#3B82F6",
      Revision: "#EF4444",
      Delivered: "#8B5CF6",
      Completed: "#22C55E",
      Cancelled: "#6B7280",
    };

    const statusDistribution = statusCounts.map((s) => ({
      name: s._id,
      value: s.count,
      color: statusColors[s._id] || "#6B7280",
    }));

    // Revenue per month for the last 12 months, from finished orders.
    // An order counts in the month it was delivered; without a usable delivery date, when it was last updated.
    const now = new Date();
    const firstMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1));
    const monthlyData = await Project.aggregate([
      { $match: { orderStatus: { $in: ["Delivered", "Completed"] } } },
      {
        $project: {
          value: 1,
          earnedAt: {
            $cond: [
              { $and: [{ $eq: [{ $type: "$deliveryDate" }, "date"] }, { $lte: ["$deliveryDate", now] }] },
              "$deliveryDate",
              "$updatedAt",
            ],
          },
        },
      },
      { $match: { earnedAt: { $gte: firstMonth } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$earnedAt" } }, revenue: { $sum: "$value" } } },
    ]);
    const revenueByMonth = new Map(monthlyData.map((m) => [m._id, m.revenue]));
    const monthlyRevenue = Array.from({ length: 12 }, (_, i) => {
      const date = new Date(Date.UTC(firstMonth.getUTCFullYear(), firstMonth.getUTCMonth() + i, 1));
      return {
        month: date.toLocaleString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }),
        revenue: revenueByMonth.get(date.toISOString().slice(0, 7)) || 0,
      };
    });

    return NextResponse.json(
      {
        totalProjects,
        activeOrders,
        overdueOrders,
        completedCount,
        cancelledCount,
        revenue,
        totalMembers,
        completionRate,
        cancelledRate,
        statusDistribution,
        monthlyRevenue,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Analytics API Error:", error);
    return NextResponse.json({ message: "Could not load the numbers" }, { status: 500 });
  }
}
