// src/services/keycloakService.js
const axios = require('axios');
const { withRetry } = require('../lib/retry');

const BASE = `${process.env.KEYCLOAK_URL}/admin/realms/${process.env.KEYCLOAK_REALM}`;

async function getAdminToken() {
  const { data } = await axios.post(
    `${process.env.KEYCLOAK_URL}/realms/${process.env.KEYCLOAK_REALM}/protocol/openid-connect/token`,
    new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.KEYCLOAK_CLIENT_ID,
      client_secret: process.env.KEYCLOAK_CLIENT_SECRET
    }),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  );
  return data.access_token;
}


async function createKeycloakUser(name, email, password = 'Facoffee@123') {
  return withRetry(async () => {
    const token = await getAdminToken();

    const resp = await axios.post(`${BASE}/users`, {
      username: email,
      email,
      firstName: name.split(' ')[0],
      lastName: name.split(' ').slice(1).join(' ') || '',
      enabled: true,
      credentials: [{ type: 'password', value: password, temporary: false }]
    }, { headers: { Authorization: `Bearer ${token}` } });

    return resp.headers['location'].split('/').pop();
  }, 'Keycloak.createUser');
}

async function deactivateKeycloakUser(keycloakId) {
  return withRetry(async () => {
    const token = await getAdminToken();
    await axios.put(`${BASE}/users/${keycloakId}`,
      { enabled: false },
      { headers: { Authorization: `Bearer ${token}` } }
    );
  }, 'Keycloak.deactivateUser');
}

async function updateKeycloakRoles(keycloakId, roles) {
  return withRetry(async () => {
    const token = await getAdminToken();
    await axios.put(`${BASE}/users/${keycloakId}`,
      { attributes: { domain_roles: roles } },
      { headers: { Authorization: `Bearer ${token}` } }
    );
  }, 'Keycloak.updateRoles');
}

module.exports = { createKeycloakUser, deactivateKeycloakUser, updateKeycloakRoles };
