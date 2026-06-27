import { AttachmentBuilder } from "discord.js";
import { messageCommand, MessageCommandContext, MessageCommandFlagKeys } from "../lib/handler/messageCommand.js";
import { selfUser } from "../events/quest/newQuests.js";
import moment from "moment-timezone";
import { generateNitroCard } from "../utils/nitroCard.js";

export default class NitroCommand extends messageCommand {
    public name: string = "nitro";
    public description: string = "Show your nitro level progress card";
    public aliases?: string[] = ["نيترو"];
    public usage: string = "{prefix}{command} [@user]";
    public examples?: string[] = ["nitro", "nitro @user", "نيترو"];
    public cooldown: number | string = "1m";
    public flags: MessageCommandFlagKeys[] = ["onlyGuild"];
    public allowedRoles?: string[] = [];

    public async execute({ message, args }: MessageCommandContext): Promise<void> {
        if (!selfUser) {
            await message.reply("❌ Bot is not ready yet. Please try again later.");
            return;
        }

        // resolve target user: mention or self
        const mentioned = message.mentions.users.first();
        const user = mentioned || message.author;

        const userProfile = (await selfUser.api.get(`users/${user.id}/profile`).catch(() => null))?.data;

        if (!userProfile) {
            await message.reply("❌ Could not fetch user profile. Make sure the account is accessible.");
            return;
        }

        if (!userProfile?.premium_since) {
            await message.reply("❌ This user does not have an active Nitro subscription.");
            return;
        }

        const nitroDate = moment(userProfile.premium_since).toDate();
        const avatarUrl = user.displayAvatarURL({ extension: "png", size: 128 });

        const cardBuffer = await generateNitroCard(user.username, avatarUrl, nitroDate).catch(() => null);

        if (!cardBuffer) {
            await message.reply("❌ Failed to generate the nitro card. Please try again.");
            return;
        }

        await message.reply({
            files: [new AttachmentBuilder(cardBuffer, { name: "nitro_card.png" })],
        });
    }
}
