import { AttachmentBuilder } from "discord.js";
import { messageCommand, MessageCommandContext, MessageCommandFlagKeys } from "../lib/handler/messageCommand.js";
import { selfUser } from "../events/quest/newQuests.js";
import moment from "moment-timezone";
import { generateBoostCard } from "../utils/boostCard.js";
import questsConfig from "../config/questsConfig.js";

export default class BoostCommand extends messageCommand {
    public name: string = "boost";
    public description: string = "Show your boost level progress card";
    public aliases?: string[] = ["بوست"];
    public usage: string = "{prefix}{command} [@user]";
    public examples?: string[] = ["boost", "boost @user", "بوست"];
    public cooldown: number | string = "1m";
    public flags: MessageCommandFlagKeys[] = ["onlyGuild"];
    public allowedRoles?: string[] = [];

    public async execute({ message, args }: MessageCommandContext): Promise<void> {
        if (!selfUser) {
            await message.reply("❌ Bot is not ready yet. Please try again later.");
            return;
        }

        const mentioned = message.mentions.users.first();
        const user = mentioned || message.author;

        const guild = message.guild;
        const member = await guild?.members.fetch(user.id).catch(() => null);

        if (!member) {
            await message.reply("❌ Could not find this member in the server.");
            return;
        }

        const userProfile = (await selfUser.api.get(`users/${user.id}/profile`).catch(() => null))?.data;

        if (!userProfile) {
            await message.reply("❌ Could not fetch user profile. Make sure the account is accessible.");
            return;
        }

        if (!userProfile?.premium_guild_since) {
            await message.reply("❌ This user is not currently boosting the server.");
            return;
        }

        const boostDate = moment(userProfile.premium_guild_since).toDate();
        const avatarUrl = user.displayAvatarURL({ extension: "png", size: 128 });

        const cardBuffer = await generateBoostCard(user.username, avatarUrl, boostDate).catch(() => null);

        if (!cardBuffer) {
            await message.reply("❌ Failed to generate the boost card. Please try again.");
            return;
        }

        await message.reply({
            files: [new AttachmentBuilder(cardBuffer, { name: "boost_card.png" })],
        });
    }
}
