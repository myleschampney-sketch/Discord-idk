import { ButtonInteraction, EmbedBuilder, MessageFlags } from "discord.js";
import { buttonCommand } from "../lib/handler/buttons.js";
import { permissionList } from "../lib/handler/messageCommand.js";
import { slashCommandFlags } from "../lib/handler/slashCommand.js";
import { CustomClient } from "../core/customClient.js";
import { I18nInstance } from "../core/i18n.js";
import { hypesquadTokens, HOUSES, buildHypesquadContainer } from "../slashCommands/hypesquad/hypesquad.js";
import axios from "axios";

export default class HypesquadButton extends buttonCommand {
    public name: string = "hypesquad";
    public description: string = "Activate HypeSquad house";
    public cooldown: number | string = 0;
    public allowedServers?: string[] = [];
    public allowedUsers?: string[] = [];
    public allowedChannels?: string[] = [];
    public bot_permissions: permissionList[] = [];
    public flags: slashCommandFlags[] = ["noReply"];

    public filter = (interaction: ButtonInteraction) =>
        interaction.customId.startsWith("hypesquad_");

    public async execute({
        interaction,
        client,
    }: {
        interaction: ButtonInteraction;
        client: CustomClient;
        i18n: I18nInstance;
        lang: string;
    }): Promise<any> {
        try {
            const house = HOUSES.find(h => h.id === interaction.customId);
            if (!house) {
                return interaction.reply({ content: "❌ Unknown house.", ephemeral: true });
            }

            const token = hypesquadTokens.get(interaction.user.id);
            if (!token) {
                return interaction.reply({
                    embeds: [new EmbedBuilder()
                        .setDescription("❌ Session expired. Please run `/hypesquad` again.")
                        .setColor("DarkRed")],
                    ephemeral: true,
                });
            }

            // Acknowledge the button — update the message in-place
            // No need to pass flags: message already has IsComponentsV2 flag
            await (interaction as any).update({
                components: [buildHypesquadContainer(client, house.id).toJSON()],
            });

            // Activate via Discord API
            try {
                await axios.put(
                    "https://discord.com/api/v9/hypesquad/online",
                    { house_id: house.houseId },
                    { headers: { Authorization: token } }
                );
                hypesquadTokens.delete(interaction.user.id);

            } catch (apiErr: any) {
                const status = apiErr?.response?.status;
                const msg = status === 401
                    ? "❌ Token is invalid or expired."
                    : status === 429
                    ? "❌ You are being rate limited. Try again later."
                    : `❌ Failed to activate HypeSquad. (${status ?? "unknown"})`;

                console.error("[HypeSquad] API error:", apiErr?.response?.data ?? apiErr.message);

                // Revert the button back to Activate state
                await (interaction as any).editReply({
                    components: [buildHypesquadContainer(client, null).toJSON()],
                });

                await interaction.followUp({
                    embeds: [new EmbedBuilder().setDescription(msg).setColor("DarkRed")],
                    ephemeral: true,
                });
            }

        } catch (err: any) {
            console.error("[HypeSquad] Button error:", err?.message ?? err);
        }
    }
}
