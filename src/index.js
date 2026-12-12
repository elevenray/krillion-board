import 'dotenv/config';
import { Client, EmbedBuilder, Events, GatewayIntentBits, MessageFlags } from 'discord.js';
import { getGuild, removeEntry, setEntry } from './store.js';
import { formatNumber, isValidDate, leaderboard, streaks, todayStr } from './stats.js';

const TZ = process.env.TIMEZONE || 'America/Los_Angeles';
const COLOR = 0x0a84c6; // deep-sea blue
const MEDALS = ['🥇', '🥈', '🥉'];

if (!process.env.DISCORD_TOKEN) {
  console.error('Missing DISCORD_TOKEN in .env');
  process.exit(1);
}

// Only the Guilds intent is needed: slash commands don't read message content.
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

client.once(Events.ClientReady, (c) => {
  console.log(`Logged in as ${c.user.tag}. Day boundaries use ${TZ}.`);
});

const spoiler = (text) => `||${text.replaceAll('|', '¦')}||`;
const rank = (i) => MEDALS[i] ?? `**${i + 1}.**`;

async function handleLog(interaction) {
  const depth = interaction.options.getNumber('depth', true);
  const rarest = interaction.options.getString('rarest')?.trim() || null;
  const today = todayStr(TZ);
  const date = interaction.options.getString('date')?.trim() || today;

  if (!isValidDate(date)) {
    return interaction.reply({
      content: 'That date needs to look like `YYYY-MM-DD`, e.g. `2026-12-11`.',
      flags: MessageFlags.Ephemeral,
    });
  }
  if (date > today) {
    return interaction.reply({ content: "You can't log a future day.", flags: MessageFlags.Ephemeral });
  }

  const { replaced } = setEntry(interaction.guildId, interaction.user.id, date, { depth, rarest });

  const days = Object.keys(getGuild(interaction.guildId)[interaction.user.id]);
  const { current, best } = streaks(days, today);

  const embed = new EmbedBuilder()
    .setColor(COLOR)
    .setTitle(replaced ? 'Result updated' : 'Dive logged')
    .setDescription(`<@${interaction.user.id}> reached depth **${formatNumber(depth)}**` + (date === today ? '' : ` on ${date}`))
    .addFields({ name: 'Streak', value: `🔥 ${current} day${current === 1 ? '' : 's'} (best ${best})`, inline: true });

  if (rarest) embed.addFields({ name: 'Rarest answer', value: spoiler(rarest), inline: true });

  return interaction.reply({ embeds: [embed] });
}

async function handleLeaderboard(interaction) {
  const period = interaction.options.getString('period') || 'week';
  const today = todayStr(TZ);
  const rows = leaderboard(getGuild(interaction.guildId), period, today);

  const title = { today: `Today's dive · ${today}`, week: 'This week', all: 'All time' }[period];
  const embed = new EmbedBuilder().setColor(COLOR).setTitle(`🌊 Krillion board · ${title}`);

  if (rows.length === 0) {
    embed.setDescription('Nobody has logged a dive yet. Use `/log` to get on the board.');
    return interaction.reply({ embeds: [embed] });
  }

  const lines = rows.slice(0, 15).map((r, i) => {
    if (period === 'today') {
      const note = r.todayEntry?.rarest ? ` · ${spoiler(r.todayEntry.rarest)}` : '';
      return `${rank(i)} <@${r.userId}> — depth **${formatNumber(r.total)}**${note}`;
    }
    return (
      `${rank(i)} <@${r.userId}> — **${formatNumber(r.total)}** total` +
      ` · ${r.days} day${r.days === 1 ? '' : 's'} · avg ${formatNumber(r.average)}` +
      ` · 🔥 ${r.currentStreak}`
    );
  });

  embed.setDescription(lines.join('\n'));
  if (period !== 'today') embed.setFooter({ text: 'Total = sum of daily depths. 🔥 = current streak.' });
  return interaction.reply({ embeds: [embed] });
}

async function handleStreak(interaction) {
  const target = interaction.options.getUser('user') ?? interaction.user;
  const days = Object.keys(getGuild(interaction.guildId)[target.id] || {});

  if (days.length === 0) {
    return interaction.reply({ content: `<@${target.id}> hasn't logged any dives yet.`, flags: MessageFlags.Ephemeral });
  }

  const { current, best } = streaks(days, todayStr(TZ));
  const embed = new EmbedBuilder()
    .setColor(COLOR)
    .setTitle('Streaks')
    .setDescription(`<@${target.id}>`)
    .addFields(
      { name: 'Current', value: `🔥 ${current} day${current === 1 ? '' : 's'}`, inline: true },
      { name: 'Best', value: `🏆 ${best} day${best === 1 ? '' : 's'}`, inline: true },
      { name: 'Total days played', value: String(days.length), inline: true },
    );
  return interaction.reply({ embeds: [embed] });
}

async function handleUndo(interaction) {
  const today = todayStr(TZ);
  const date = interaction.options.getString('date')?.trim() || today;

  if (!isValidDate(date)) {
    return interaction.reply({ content: 'That date needs to look like `YYYY-MM-DD`.', flags: MessageFlags.Ephemeral });
  }

  const removed = removeEntry(interaction.guildId, interaction.user.id, date);
  return interaction.reply({
    content: removed ? `Removed your result for ${date}.` : `You don't have a result logged for ${date}.`,
    flags: MessageFlags.Ephemeral,
  });
}

const handlers = {
  log: handleLog,
  leaderboard: handleLeaderboard,
  streak: handleStreak,
  undo: handleUndo,
};

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  if (!interaction.guildId) {
    return interaction.reply({ content: 'Use this in your server, not in DMs.', flags: MessageFlags.Ephemeral });
  }

  const handler = handlers[interaction.commandName];
  if (!handler) return;

  try {
    await handler(interaction);
  } catch (err) {
    console.error(`/${interaction.commandName} failed:`, err);
    const msg = { content: 'Something went wrong on my end. Try again in a moment.', flags: MessageFlags.Ephemeral };
    if (interaction.replied || interaction.deferred) await interaction.followUp(msg).catch(() => {});
    else await interaction.reply(msg).catch(() => {});
  }
});

client.login(process.env.DISCORD_TOKEN);
