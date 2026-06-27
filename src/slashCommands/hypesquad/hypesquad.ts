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

// Temporary token store: userId → token
export const hypesquadTokens = new Map<string, string>();

const HOUSES = [
    {
        id: "bravery",
        houseId: 1,
        name: "HypeSquad Bravery",
        emoji: "<:house_bravery:1025455708197568512>",
        fallbackEmoji: "🛡️",
        description: "HypeSquad Brilliance members value logic, creativity, and strategy. They prefer thinking things through and finding smart solutions.",
    },
    {
        id: "brilliance",
        houseId: 2,
        name: "HypeSquad Brilliance",
        emoji: "<:house_brilliance:1025456071444815892>",
        fallbackEmoji: "🔥",
        description: "HypeSquad Brilliance members value logic, creativity, and strategy. They prefer thinking things through and finding smart solutions.",
    },
    {
        id: "balance",
        houseId: 3,
        name: "HypeSquad Balance",
        emoji: "<:house_balance:1025456588363776080>",
        fallbackEmoji: "⚖️",
        description: "HypeSquad Balance members are calm and fair. They focus on teamwork, stability, and keeping things running smoothly.",
    },
];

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

        // Store token temporarily for button handler
        hypesquadTokens.set(interaction.user.id, token);
        setTimeout(() => hypesquadTokens.delete(interaction.user.id), 5 * 60 * 1000); // expire after 5 min

        const getEmoji = (house: typeof HOUSES[0]) => {
            const custom = client.getEmoji(
                house.id === "bravery" ? "house_bravery" :
                house.id === "brilliance" ? "house_brilliance" : "house_balance",
                false
            );
            return custom || house.fallbackEmoji;
        };

        const container = new ContainerBuilder()
            .setAccentColor(0x00bcd4)

            // ── Header ────────────────────────────────────────────────────────
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
                    `## HypeSquad Unlocker\nDiscord removed the direct HypeSquad badge activation feature, but this command can activate it for you using the API.`
                )
            )

            .addSeparatorComponents(new SeparatorBuilder().setDivider(true))

            // ── Bravery ───────────────────────────────────────────────────────
            .addSectionComponents(
                new SectionBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            `${getEmoji(HOUSES[0])} **${HOUSES[0].name}**\n- ${HOUSES[0].description}`
                        )
                    )
                    .setButtonAccessory(
                        new ButtonBuilder()
                            .setCustomId(`hypesquad_bravery`)
                            .setLabel("Activate")
                            .setStyle(ButtonStyle.Success)
                    )
            )

            // ── Brilliance ────────────────────────────────────────────────────
            .addSectionComponents(
                new SectionBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            `${getEmoji(HOUSES[1])} **${HOUSES[1].name}**\n- ${HOUSES[1].description}`
                        )
                    )
                    .setButtonAccessory(
                        new ButtonBuilder()
                            .setCustomId(`hypesquad_brilliance`)
                            .setLabel("Activate")
                            .setStyle(ButtonStyle.Success)
                    )
            )

            // ── Balance ───────────────────────────────────────────────────────
            .addSectionComponents(
                new SectionBuilder()
                    .addTextDisplayComponents(
                        new TextDisplayBuilder().setContent(
                            `${getEmoji(HOUSES[2])} **${HOUSES[2].name}**\n- ${HOUSES[2].description}`
                        )
                    )
                    .setButtonAccessory(
                        new ButtonBuilder()
                            .setCustomId(`hypesquad_balance`)
                            .setLabel("Activate")
                            .setStyle(ButtonStyle.Success)
                    )
            )

            .addSeparatorComponents(new SeparatorBuilder().setDivider(true));

        await interaction.editReply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
        });
    }
}
