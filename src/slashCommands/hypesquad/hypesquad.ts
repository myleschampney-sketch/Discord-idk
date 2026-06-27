import {
    ButtonBuilder,
    ButtonStyle,
    ChatInputCommandInteraction,
    ContainerBuilder,
    SectionBuilder,
    SeparatorBuilder,
    TextDisplayBuilder,
    MessageFlags,
    SlashCommandStringOption,
} from "discord.js";
import { SlashCommand, slashCommandFlags } from "../../lib/handler/slashCommand.js";
import { CustomClient } from "../../core/customClient.js";
import { permissionList } from "../../lib/handler/messageCommand.js";
import { I18nInstance } from "../../core/i18n.js";
import { check_token, cleanToken, isValidDiscordToken } from "../../utils/quest/tokenUtils.js";
import { EmbedBuilder } from "../../lib/handler/embedBuilder.js";

export const hypesquadTokens = new Map<string, string>();

export const HOUSES = [
    {
        id: "hypesquad_bravery",
        houseId: 1,
        name: "HypeSquad Bravery",
        emojiKey: "house_bravery",
        fallback: "🛡️",
        description: "HypeSquad Brilliance members value logic, creativity, and strategy. They prefer thinking things through and finding smart solutions.",
    },
    {
        id: "hypesquad_brilliance",
        houseId: 2,
        name: "HypeSquad Brilliance",
        emojiKey: "house_brilliance",
        fallback: "🔥",
        description: "HypeSquad Brilliance members value logic, creativity, and strategy. They prefer thinking things through and finding smart solutions.",
    },
    {
        id: "hypesquad_balance",
        houseId: 3,
        name: "HypeSquad Balance",
        emojiKey: "house_balance",
        fallback: "⚖️",
        description: "HypeSquad Balance members are calm and fair. They focus on teamwork, stability, and keeping things running smoothly.",
    },
];

export function buildHypesquadContainer(client: CustomClient, activatedId: string | null = null): ContainerBuilder {
    const container = new ContainerBuilder()
        .setAccentColor(0x00bcd4)
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                `## HypeSquad Unlocker\nDiscord removed the direct HypeSquad badge activation feature, but this command can activate it for you using the API.`
            )
        )
        .addSeparatorComponents(new SeparatorBuilder().setDivider(true));

    for (const house of HOUSES) {
        const emoji = client.getEmoji(house.emojiKey, false) || house.fallback;
        const isActivated = activatedId === house.id;

        const button = new ButtonBuilder()
            .setCustomId(house.id)
            .setLabel(isActivated ? "Inactive" : "Activate")
            .setStyle(isActivated ? ButtonStyle.Danger : ButtonStyle.Success)
            .setDisabled(isActivated);

        container.addSectionComponents(
            new SectionBuilder()
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        `${emoji} **${house.name}**\n- ${house.description}`
                    )
                )
                .setButtonAccessory(button)
        );
    }

    container.addSeparatorComponents(new SeparatorBuilder().setDivider(true));
    return container;
}

export default class HypesquadCommand extends SlashCommand {
    public name: string = "hypesquad";
    public description: string = "Activate your HypeSquad house using the API";
    public options = [
        new SlashCommandStringOption()
            .setName("access")
            .setDescription("Your account token")
            .setRequired(true)
            .setMinLength(50)
            .setMaxLength(100),
    ];
    public cooldown: number | string = "5s";
    public allowedRoles?: string[] = [];
    public allowedServers?: string[] = [];
    public allowedUsers?: string[] = [];
    public allowedChannels?: string[] = [];
    public permissions: permissionList[] = [];
    public bot_permissions: permissionList[] = [];
    public flags: slashCommandFlags[] = ["ephemeral"];

    public async execute({
        interaction,
        client,
        i18n,
    }: {
        interaction: ChatInputCommandInteraction;
        client: CustomClient;
        i18n: I18nInstance;
        lang: string;
    }): Promise<any> {

        const token = cleanToken(interaction.options.getString("access", true));

        if (!isValidDiscordToken(token)) {
            return interaction.editReply({
                embeds: [new EmbedBuilder().setDescription("❌ Invalid token format.").setColor("DarkRed")],
            });
        }

        const valid = await check_token(token);
        if (!valid) {
            return interaction.editReply({
                embeds: [new EmbedBuilder().setDescription("❌ Token is invalid or expired.").setColor("DarkRed")],
            });
        }

        hypesquadTokens.set(interaction.user.id, token);
        setTimeout(() => hypesquadTokens.delete(interaction.user.id), 5 * 60 * 1000);

        await interaction.editReply({
            components: [buildHypesquadContainer(client, null)],
            flags: MessageFlags.IsComponentsV2,
        });
    }
}
