import { z } from "zod";
import { McpToolResult } from "../types.js";

import * as login from "./login.js";
import * as getAthleteWorkouts from "./get-athlete-workouts.js";
import * as getMyWorkouts from "./get-my-workouts.js";
import * as getWorkoutDetails from "./get-workout-details.js";

export interface ToolDefinition {
  name: string;
  description: string;
  schema: z.ZodObject<z.ZodRawShape>;
  handler: (input: z.infer<z.ZodObject<z.ZodRawShape>>) => Promise<McpToolResult>;
}

export const TOOLS: ToolDefinition[] = [
  {
    ...login.definition,
    schema: login.schema,
    handler: login.handler as ToolDefinition["handler"],
  },
  {
    ...getAthleteWorkouts.definition,
    schema: getAthleteWorkouts.schema,
    handler: getAthleteWorkouts.handler as ToolDefinition["handler"],
  },
  {
    ...getMyWorkouts.definition,
    schema: getMyWorkouts.schema,
    handler: getMyWorkouts.handler as ToolDefinition["handler"],
  },
  {
    ...getWorkoutDetails.definition,
    schema: getWorkoutDetails.schema,
    handler: getWorkoutDetails.handler as ToolDefinition["handler"],
  },
];
