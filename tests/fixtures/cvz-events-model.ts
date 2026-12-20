import { randomUUID } from "node:crypto";
import type CvzEventsModel from "../../src/models/cvz-events-model.js";
import type { CvzEvent } from "../../src/types/cvz-events/cvz-events-model.js";

type CvzEventsTransaction = { events: Map<string, CvzEvent> };

export default function createCvzEventsModel<Transaction extends CvzEventsTransaction>(): CvzEventsModel<Transaction> {
    return {
        getAll: async ({ clientTx }) => [...clientTx.events.values()],
        getById: async ({ clientTx, id }) => clientTx.events.get(id.toLowerCase()) ?? null,
        async insert({ clientTx, event }) {
            const created = { id: randomUUID(), ...event };
            clientTx.events.set(created.id, created);
            return created;
        },
        async update({ clientTx, id, data }) {
            const current = clientTx.events.get(id.toLowerCase());
            if (!current) {
                return null;
            }

            const updated = { ...current, ...data };
            clientTx.events.set(current.id, updated);
            return updated;
        }
    };
}
