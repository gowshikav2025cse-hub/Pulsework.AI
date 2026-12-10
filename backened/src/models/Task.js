
import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },
        owner: {
            type: String,
            required: true,
            trim: true
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        workspaceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Workspace",
            default: null
        },
        description: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            enum: ["To do", "Doing", "Done"],
            default: "To do"
        },
        priority: {
            type: String,
            enum: ["Low", "Medium", "High"],
            default: "Medium"
        },
        dueDate: {
            type: String,
            default: ""
        },
        attachments: {
            type: [{
                publicId: {
                    type: String,
                    required: true
                },
                url: {
                    type: String,
                    required: true
                },
                originalName: {
                    type: String,
                    required: true
                },
                mimeType: {
                    type: String,
                    required: true
                },
                size: {
                    type: Number,
                    required: true
                }
            }],
            default: []
        }
    },
    {
        timestamps: true
    }
);

const Task = mongoose.model("Task", taskSchema, "tasks");

export default Task;
