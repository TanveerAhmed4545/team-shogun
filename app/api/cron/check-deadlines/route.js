import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Project from "@/models/Project";
import User from "@/models/User";
import Notification from "@/models/Notification";
import { emailService } from "@/lib/services/email.service";
import { emitSocketEvent } from "@/lib/socket-emitter";
import { config } from "@/lib/config";

// Alerts are on unless the person switched them off in Settings
const wants = (user, preference) => user.preferences?.[preference] !== false;

export async function GET(req) {
  try {
    // 1. Security check
    const authHeader = req.headers.get('authorization');
    if (!config.CRON_SECRET || authHeader !== `Bearer ${config.CRON_SECRET}`) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const in72h = new Date(now.getTime() + 72 * 60 * 60 * 1000);

    // Find projects due soon that haven't been notified yet
    const projects = await Project.find({
      orderStatus: { $nin: ["Completed", "Delivered", "Cancelled"] },
      $or: [
        { deadline: { $lte: in24h, $gte: now }, notified24h: { $ne: true } },
        { deadline: { $lte: in72h, $gte: now }, notified72h: { $ne: true } }
      ]
    });

    if (projects.length === 0) {
      return NextResponse.json({ message: "No new deadlines to process." }, { status: 200 });
    }

    const people = await User.find({ status: "active" }).select("name email role preferences");

    let count = 0;
    for (const project of projects) {
      const isCritical = project.deadline <= in24h;
      const hoursLeft = Math.round((project.deadline.getTime() - now.getTime()) / (1000 * 60 * 60));
      const urgency = isCritical ? "🔥 CRITICAL" : "⚠️ WARNING";

      // Older orders only store the developer's name
      const developerId = project.developer?.id && String(project.developer.id);
      const developer = people.find((user) =>
        developerId ? String(user._id) === developerId : project.developer?.name && user.name === project.developer.name
      );

      // The assigned developer and every admin; an admin who is the developer is told once
      const recipients = people.filter(
        (user) => (user === developer || user.role === "admin") && wants(user, "deadlineAlerts")
      );

      await Promise.all(
        recipients.map(async (user) => {
          const assignedTo = user === developer ? "you" : project.developer?.name || "nobody yet";
          const notification = await Notification.create({
            userId: user._id,
            title: `${urgency}: Deadline Approaching`,
            message: `Order ${project.orderId} is due in ${hoursLeft} hours. Assigned to ${assignedTo}.`,
            type: "deadline",
            link: "/projects",
          });
          await emitSocketEvent(`user-${user._id}`, "notification-received", notification);

          if (user.email && wants(user, "emailNotifications")) {
            await emailService.sendDeadlineEmail({
              to: user.email,
              name: user.name,
              orderId: project.orderId,
              deadline: project.deadline,
              assignedTo,
              isCritical,
            });
          }
        })
      );

      // A 24h alert also replaces a missed 72h one
      await Project.updateOne({ _id: project._id }, { notified72h: true, ...(isCritical && { notified24h: true }) });
      count++;
    }

    return NextResponse.json({ 
      message: `Processed ${count} approaching deadlines.` 
    }, { status: 200 });

  } catch (error) {
    console.error("❌ Cron Deadline Check Error:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
