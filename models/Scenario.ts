import { model, models, Schema, type InferSchemaType } from "mongoose";
import type { EstimateResult, WorkloadInput } from "@/lib/types";

const scenarioSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: Date.now, required: true },
    input: { type: Schema.Types.Mixed, required: true },
    result: { type: Schema.Types.Mixed, required: true },
  },
  { versionKey: false },
);

export type ScenarioDocument = InferSchemaType<typeof scenarioSchema> & {
  input: WorkloadInput;
  result: EstimateResult;
};

const Scenario = models.Scenario || model("Scenario", scenarioSchema);

export default Scenario;
