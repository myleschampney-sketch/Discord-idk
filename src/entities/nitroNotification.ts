import { Entity, Column } from "typeorm";
import BaseDocument from "../lib/handler/BaseDocument.js";

@Entity("nitro_notifications")
class NitroNotificationEntity extends BaseDocument {
    @Column()
    userId: string;

    @Column()
    nitroStartDate: string; // ISO date string

    @Column()
    targetLevel: string; // e.g. "Gold"

    @Column()
    targetMonths: number; // months needed to reach targetLevel

    @Column({ default: false })
    notified: boolean;
}

export default NitroNotificationEntity;
