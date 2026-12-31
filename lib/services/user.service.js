import dbConnect from "@/lib/db";
import User from "@/models/User";
import mongoose from "mongoose";
import Project from "@/models/Project";

class UserService {
  async getAllUsers(excludePasswords = true) {
    await dbConnect();
    let query = User.find({});
    if (excludePasswords) {
      query = query.select("-password");
    }
    return query.sort({ performance_score: -1 });
  }

  async getUserById(id) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) return null;
    await dbConnect();
    return User.findById(id).select("-password");
  }

  // Names still identify developers on older projects, so two users must not share one
  async isNameTaken(name, exceptId) {
    await dbConnect();
    const exact = new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    return Boolean(await User.exists({ name: exact, ...(exceptId && { _id: { $ne: exceptId } }) }));
  }

  async updateUser(id, data) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) return null;
    await dbConnect();
    const before = data.name ? await User.findById(id).select("name") : null;
    const user = await User.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).select("-password");

    if (user && before && before.name !== user.name) {
      // carry the user's projects over to the new name, linking any that only stored the old one
      await Project.updateMany({ "developer.id": null, "developer.name": before.name }, { $set: { "developer.id": user._id } });
      await Project.updateMany({ "developer.id": user._id }, { $set: { "developer.name": user.name } });
    }
    return user;
  }

  async deleteUser(id) {
    if (!id || !mongoose.Types.ObjectId.isValid(id)) return null;
    await dbConnect();
    return User.findByIdAndDelete(id);
  }
}

export const userService = new UserService();
