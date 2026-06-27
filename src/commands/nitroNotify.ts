import { EmbedBuilder } from "discord.js";
import { messageCommand, MessageCommandContext, MessageCommandFlagKeys } from "../lib/handler/messageCommand.js";
import { nitroNotificationRepo } from "../core/cache.js";

const VALID_LEVELS = [
    { level: "Bronze", months: 1 },
    { level: "Silver", months: 3 },
    { level: "Gold", months: 6 },
    { level: "Platinum", months: 12 },
    { level: "Diamond", months: 24 },
    { level: "Emerald", months: 36 },
    { level: "Ruby", months: 60 },
    { level: "Opal", months: 72 },
];

export default class nitroNotify extends messageCommand {
    public name: string = "nitronotify";
    public description: string = "Subscribe or unsubscribe from nitro level notifications.";
    public aliases?: string[] = ["nn", "nitro-notify"];
    public usage: string = "{prefix}{command} <level> <nitro_start_date>";
    public examples?: string[] = [
        "nitronotify Bronze 2026-01-07",
        "nn Gold 2026-01-07",
    ];
    public cooldown: number | string = "5s";
    public flags: MessageCommandFlagKeys[] = ["onlyGuild"];
    public allowedRoles?: string[] = [];

    public async execute(options: MessageCommandContext): Promise<void> {
        const { message, args, i18n } = options;

        if (args.length < 2) {
            const levelList = VALID_LEVELS.map(l => `\`${l.level}\``).join(", ");
            await message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setDescription(
                            `❌ **الاستخدام:** \`!nitronotify <المستوى> <تاريخ_بدء_النيترو>\`\n` +
                            `**مثال:** \`!nitronotify Gold 2026-01-07\`\n\n` +
                            `**المستويات المتاحة:**\n${levelList}`
                        )
                        .setColor("DarkRed")
                ]
            });
            return;
        }

        const inputLevel = args[0];
        const inputDate = args[1];

        const targetLevelData = VALID_LEVELS.find(
            l => l.level.toLowerCase() === inputLevel.toLowerCase()
        );

        if (!targetLevelData) {
            const levelList = VALID_LEVELS.map(l => `\`${l.level}\``).join(", ");
            await message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setDescription(
                            `❌ **المستوى غير صحيح:** \`${inputLevel}\`\n\n` +
                            `**المستويات المتاحة:**\n${levelList}`
                        )
                        .setColor("DarkRed")
                ]
            });
            return;
        }

        const nitroStartDate = new Date(inputDate);
        if (isNaN(nitroStartDate.getTime())) {
            await message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setDescription(
                            `❌ **التاريخ غير صحيح:** \`${inputDate}\`\n` +
                            `**الصيغة الصحيحة:** \`YYYY-MM-DD\` مثل \`2026-01-07\``
                        )
                        .setColor("DarkRed")
                ]
            });
            return;
        }

        const userId = message.author.id;
        const existing = await nitroNotificationRepo.findOne({
            where: { userId, targetLevel: targetLevelData.level, notified: false } as any
        });

        if (existing) {
            await nitroNotificationRepo.remove(existing);
            await message.reply({
                embeds: [
                    new EmbedBuilder()
                        .setDescription(
                            `🔕 تم إلغاء التنبيه لمستوى **${targetLevelData.level}**.`
                        )
                        .setColor("DarkRed")
                ]
            });
            return;
        }

        const notification = nitroNotificationRepo.create({
            userId,
            nitroStartDate: nitroStartDate.toISOString(),
            targetLevel: targetLevelData.level,
            targetMonths: targetLevelData.months,
            notified: false,
        });
        await nitroNotificationRepo.save(notification);

        await message.reply({
            embeds: [
                new EmbedBuilder()
                    .setDescription(
                        `🔔 تم تفعيل التنبيه!\n` +
                        `سيتم إشعارك عند وصولك لمستوى **${targetLevelData.level}**.`
                    )
                    .setColor("Green")
            ]
        });
    }
}
