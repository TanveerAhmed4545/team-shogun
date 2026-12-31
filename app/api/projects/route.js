import { projectService } from "@/lib/services/project.service";
import { ApiResponse } from "@/lib/utils/api-response";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import User from "@/models/User";
import { z } from "zod";
import { pickProjectFields } from "@/lib/permissions";
import { isSafeLink } from "@/lib/utils/safe-content";

const projectSchema = z.object({
  clientName: z.string().min(2, "Client name is required").max(100),
  profileName: z.string().min(2, "Profile name is required").max(100),
  orderId: z.string().min(3, "Order ID is required").max(50),
  value: z.number().min(0, "Value cannot be negative"),
  orderStatus: z.enum(["Pending", "WIP", "Revision", "Delivered", "Completed", "Cancelled"]).optional(),
  deadline: z.string().refine(val => !isNaN(Date.parse(val)), "Invalid deadline date"),
  developer: z.object({
    id: z.string().optional(),
    name: z.string().optional()
  }).optional(),
  orderSheet: z.string().max(2000).refine(isSafeLink, "That order sheet link is not allowed").optional(),
}).passthrough();

import { checkRateLimit } from "@/lib/utils/rate-limit";

import mongoose from "mongoose";

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.status !== "active") {
      return ApiResponse.unauthorized("Authentication required");
    }

    const { searchParams } = new URL(req.url);
    const developerId = searchParams.get("developer");
    let filter = {};
    
    if (developerId) {
      if (mongoose.Types.ObjectId.isValid(developerId)) {
        const user = await User.findById(developerId);
        filter = user ? { $or: [{ "developer.id": developerId }, { "developer.name": user.name }] } : { "developer.id": developerId };
      } else {
        filter = { "developer.name": developerId };
      }
    }
    
    const limit = searchParams.get("limit") ? Math.min(parseInt(searchParams.get("limit"), 10) || 50, 200) : 0;
    const projects = await projectService.getAllProjects(filter, limit);
    return ApiResponse.success(projects);
  } catch (error) {
    console.error("Projects GET Error:", error);
    return ApiResponse.error("Could not fetch projects");
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.status !== "active") {
      return ApiResponse.unauthorized("Authentication required or account inactive");
    }

    // Rate limiting (max 10 requests per minute per user)
    const isAllowed = await checkRateLimit(`project_create_${session.user.id}`, 10, 60000);
    if (!isAllowed) {
      return ApiResponse.error("Too many requests, please try again later.", 429);
    }

    const body = await req.json();
    
    // Validate input payload
    const parsed = projectSchema.safeParse(body);
    if (!parsed.success) {
      return ApiResponse.error(parsed.error.issues[0].message, 400);
    }
    
    if (!body.allowDuplicate && (await projectService.orderIdExists(parsed.data.orderId))) {
      return ApiResponse.error(`Order ${parsed.data.orderId} already exists`, 409);
    }

    const isAdmin = session.user.role === "admin";
    const data = pickProjectFields(parsed.data, { isAdmin, isCreator: true });
    if (isAdmin) {
      const name = data.developer?.name || "";
      const developer = name ? await User.findOne({ name }) : null;
      data.developer = { name, ...(developer && { id: developer._id }) };
    } else {
      // members can only open orders for themselves
      data.developer = { id: session.user.id, name: session.user.name };
    }
    const project = await projectService.createProject(data, session.user);

    return ApiResponse.success(project, "Project created successfully", 201);
  } catch (error) {
    console.error("Projects POST Error:", error);
    return ApiResponse.error("Failed to create project");
  }
}
