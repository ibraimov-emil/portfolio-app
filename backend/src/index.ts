import initWebSocket from './websocket';

const AUDIO_PUBLIC_ACTIONS = [
  'api::audio-room.audio-room.find',
  'api::audio-room.audio-room.findOne',
  'api::audio-room.audio-room.create',
  'api::audio-track.audio-track.find',
  'api::audio-track.audio-track.findOne',
  'api::audio-track.audio-track.create',
  'api::audio-tag.audio-tag.find',
  'api::audio-tag.audio-tag.findOne',
  'plugin::upload.content-api.find',
  'plugin::upload.content-api.findOne',
];

const AUDIO_AUTHENTICATED_ACTIONS = [
  ...AUDIO_PUBLIC_ACTIONS,
  'api::audio-track.audio-track.delete',
];

async function ensureRolePermissions(strapi: any, roleType: string, actions: string[]) {
  const role = await strapi.db.query('plugin::users-permissions.role').findOne({
    where: { type: roleType },
  });
  if (!role) return;

  for (const action of actions) {
    const existing = await strapi.db.query('plugin::users-permissions.permission').findOne({
      where: {
        action,
        role: role.id,
      },
    });

    if (!existing) {
      await strapi.db.query('plugin::users-permissions.permission').create({
        data: {
          action,
          role: role.id,
        },
      });
      strapi.log.info(`Granted ${roleType} permission: ${action}`);
    }
  }
}

async function ensureAudioPracticeEntry(strapi: any) {
  try {
    const existing = await strapi.db.query('api::practice.practice').findOne({
      where: { link: 'audio-together' },
    });

    if (existing) return;

    await strapi.documents('api::practice.practice').create({
      status: 'published',
      data: {
        title: 'Audio Together',
        description:
          'Collaborative music listening rooms: create public or private rooms, upload tracks or pick from the library, and listen together in sync across devices.',
        componentName: 'audio-together',
        link: 'audio-together',
      },
    });
    strapi.log.info('Seeded practice entry: Audio Together');
  } catch (error) {
    strapi.log.warn(`Could not seed Audio Together practice entry: ${error}`);
  }
}

export default {
  /**
   * An asynchronous register function that runs before
   * your application is initialized.
   *
   * This gives you an opportunity to extend code.
   */
  register(/*{ strapi }*/) {},

  /**
   * An asynchronous bootstrap function that runs before
   * your application gets started.
   *
   * This gives you an opportunity to set up your data model,
   * run jobs, or perform some special logic.
   */
  async bootstrap({ strapi }) {
    // Initialize WebSocket server
    initWebSocket(strapi);

    // Public read access for published blog posts (find / findOne)
    try {
      await ensureRolePermissions(strapi, 'public', [
        'api::post.post.find',
        'api::post.post.findOne',
      ]);
    } catch (error) {
      strapi.log.warn(`Could not ensure public Post permissions: ${error}`);
    }

    // Audio Together permissions (guests can create rooms and upload tracks,
    // both guest and authenticated roles can read/use the audio APIs).
    try {
      await ensureRolePermissions(strapi, 'public', AUDIO_PUBLIC_ACTIONS);
      await ensureRolePermissions(strapi, 'authenticated', AUDIO_AUTHENTICATED_ACTIONS);
    } catch (error) {
      strapi.log.warn(`Could not ensure Audio Together permissions: ${error}`);
    }

    await ensureAudioPracticeEntry(strapi);
  },
};
