import { ButtonInteraction, EmbedBuilder } from "discord.js";
import { buttonCommand } from "../lib/handler/buttons.js";
import { permissionList } from "../lib/handler/messageCommand.js";
import { slashCommandFlags } from "../lib/handler/slashCommand.js";
import { CustomClient } from "../core/customClient.js";
import { I18nInstance } from "../core/i18n.js";
import { hypesquadTokens } from "../slashCommands/hypesquad/hypesquad.js";
import axios from "axios";

const HOUSE_NAMES: Record<string, { id: number; label: string }> = {
    hypesquad_bravery:    { id: 1, label: "HypeSquad Bravery" },
    hypesquad_brilliance: { id: 2, label: "HypeSquad Brilliance" },
    hypesquad_balance:    { id: 3, label: "HypeSquad Balance" },
};

export default class HypesquadButton extends buttonCommand {
    public name: string = "hypesquad";
    public description: string = "Activate HypeSquad house";
    public cooldown: number | string = "5s";
    public allowedServers?: string[] = [];
    public allowedUsers?: string[] = [];
    public allowedChannels?: string[] = [];
    public bot_permissions: permissionList[] = [];
    public flags: slashCommandFlags[] = ["noReply"];

    // Match any button whose customId starts with "hypesquad_"
    public filter = (interaction: ButtonInteraction) =>
        interaction.customId.startsWith("hypesquad_");

    public async execute({
        interaction,
        i18n,
    }: {
        interaction: ButtonInteraction;
        client: CustomClient;
        i18n: I18nInstance;
        lang: string;
    }): Promise<any> {

        const house = HOUSE_NAMES[interaction.customId];
        if (!house) return interaction.reply({ content: "❌ Unknown house.", ephemeral: true });

        const token = hypesquadTokens.get(interaction.user.id);
        if (!token) {
            return interaction.reply({
                embeds: [new EmbedBuilder().setDescription("❌ Session expired. Please run `/hypesquad` again.").setColor("DarkRed")],
                ephemeral: true,
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            await axios.put(
                "https://discord.com/api/v9/hypesquad/online",
                { house_id: house.id },
                { headers: { Authorization: token } }
            );

            hypesquadTokens.delete(interaction.user.id);

            return interaction.editReply({
                embeds: [
                    new EmbedBuilder()
                        .setDescription(`✅ Successfully activated **${house.label}**!`)
                        .setColor("Green"),
                ],
            });
        } catch (err: any) {
            const status = err?.response?.status;
            const msg = status === 401
                ? "❌ Token is invalid or expired."
                : status === 429
                ? "❌ You are being rate limited. Please try again later."
                : "❌ Failed to activate HypeSquad. Please try again.";

            return interaction.editReply({
                embeds: [new EmbedBuilder().setDescription(msg).setColor("DarkRed")],
            });
        }
    }
}
