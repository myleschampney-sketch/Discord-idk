import { AttachmentBuilder, ChatInputCommandInteraction, EmbedBuilder, GuildMember, SlashCommandUserOption } from "discord.js";
import { SlashCommand, slashCommandFlags } from "../../lib/handler/slashCommand.js";
import { CustomClient } from "../../core/customClient.js";
import { permissionList } from "../../lib/handler/messageCommand.js";
import { I18nInstance } from "../../core/i18n.js";
import questsConfig from "../../config/questsConfig.js";
import { selfUser } from "../../events/quest/newQuests.js";
import moment from "moment-timezone";
import { generateBoostCard } from "../../utils/boostCard.js";

export default class BoostCommand extends SlashCommand {
    public name: string = "boost";
    public description: string = "Show your boost level progress card";
    public options = [
        new SlashCommandUserOption().setRequired(false).setName("member").setDescription("account"),
    ];
    public cooldown: number | string = "1m";
    public allowedRoles?: string[] = [];
    public allowedServers?: string[] = [];
    public allowedUsers?: string[] = [];
    public allowedChannels?: string[] = [];
    public permissions: permissionList[] = [];
    public bot_permissions: permissionList[] = [];
    public flags: slashCommandFlags[] = ["ephemeral", "onlyDm", "onlyGuild"];

    public async execute({
        interaction,
        client,
        i18n,
        lang
    }: {
        interaction: ChatInputCommandInteraction;
        client: CustomClient;
        i18n: I18nInstance;
        lang: string;
    }): Promise<any> {
        if (!selfUser) {
            return interaction.editReply({
                embeds: [new EmbedBuilder().setDescription(i18n.t("boost.botNotReady")).setColor("DarkRed")]
            });
        }

        const guild = questsConfig.serverId.includes(interaction.guildId)
            ? interaction.guild
            : client.guilds.cache.get(questsConfig.serverId);

        const user = guild && (interaction.options.getUser("member") || interaction.user) || null;
        const member: GuildMember = user && await guild.members.fetch(user.id).catch(() => null);

        if (!member) {
            return interaction.editReply({
                embeds: [new EmbedBuilder().setDescription(i18n.t("boost.memberNotFound")).setColor("DarkRed")]
            });
        }

        const userProfile = (await selfUser.api.get(`users/${member.user.id}/profile`).catch(() => null))?.data;

        if (!userProfile) {
            return interaction.editReply({
                embeds: [new EmbedBuilder().setDescription(i18n.t("boost.userProfileNotFound")).setColor("DarkRed")]
            });
        }

        if (!userProfile?.premium_guild_since) {
            return interaction.editReply({
                embeds: [new EmbedBuilder().setDescription(i18n.t("boost.noActiveBoost")).setColor("DarkRed")]
            });
        }

        const boostDate = moment(userProfile.premium_guild_since).toDate();
        const avatarUrl = user.displayAvatarURL({ extension: "png", size: 128 });

        const cardBuffer = await generateBoostCard(user.username, avatarUrl, boostDate).catch(() => null);

        if (!cardBuffer) {
            return interaction.editReply({
                embeds: [new EmbedBuilder().setDescription("❌ Failed to generate the boost card. Please try again.").setColor("DarkRed")]
            });
        }

        return interaction.editReply({
            files: [new AttachmentBuilder(cardBuffer, { name: "boost_card.png" })],
        });
    }
}
