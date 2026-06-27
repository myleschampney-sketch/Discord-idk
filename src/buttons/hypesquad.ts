import { ButtonInteraction, EmbedBuilder, MessageFlags } from "discord.js";
import { buttonCommand } from "../lib/handler/buttons.js";
import { permissionList } from "../lib/handler/messageCommand.js";
import { slashCommandFlags } from "../lib/handler/slashCommand.js";
import { CustomClient } from "../core/customClient.js";
import { I18nInstance } from "../core/i18n.js";
import { hypesquadTokens, HOUSES, buildHypesquadContainer } from "../slashCommands/hypesquad/hypesquad.js";
import { customAxiosWithProxy } from "../utils/quest/axiosInstance.js";

const IS_COMPONENTS_V2 = 1 << 15; // MessageFlags.IsComponentsV2 = 32768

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

            // Step 1: Acknowledge the button AND update message in one raw REST call
            // discord.js's update() drops the IS_COMPONENTS_V2 flag, so we bypass it
            await client.rest.post(
                `/interactions/${interaction.id}/${interaction.token}/callback`,
                {
                    body: {
                        type: 7, // UPDATE_MESSAGE
                        data: {
                            flags: IS_COMPONENTS_V2,
                            components: [buildHypesquadContainer(client, house.id).toJSON()],
                        },
                    },
                }
            );

            // Step 2: Activate HypeSquad via Discord API
            try {
                const api = customAxiosWithProxy(token);
                await api.put("/hypesquad/online", { house_id: house.houseId });
                hypesquadTokens.delete(interaction.user.id);
                console.log(`[HypeSquad] Activated house ${house.name} for user ${interaction.user.id}`);

            } catch (apiErr: any) {
                const status = apiErr?.response?.status;
                const msg = status === 401
                    ? "❌ Token is invalid or expired."
                    : status === 429
                    ? "❌ You are being rate limited. Try again later."
                    : `❌ Failed to activate. (${status ?? "unknown error"})`;

                console.error("[HypeSquad] API error:", apiErr?.response?.data ?? apiErr.message);

                // Revert the message back to original state
                await client.rest.patch(
                    `/webhooks/${client.application!.id}/${interaction.token}/messages/@original`,
                    {
                        body: {
                            flags: IS_COMPONENTS_V2,
                            components: [buildHypesquadContainer(client, null).toJSON()],
                        },
                    }
                );

                await client.rest.post(
                    `/webhooks/${client.application!.id}/${interaction.token}`,
                    {
                        body: {
                            embeds: [new EmbedBuilder().setDescription(msg).setColor("DarkRed").toJSON()],
                            flags: MessageFlags.Ephemeral,
                        },
                    }
                );
            }

        } catch (err: any) {
            console.error("[HypeSquad] Button error:", err?.message ?? err);
        }
    }
}
