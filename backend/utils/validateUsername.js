const USERNAME_REGEX = /^[a-zA-Z0-9._]{3,24}$/;

const validateUsername = (username) => {
  if (typeof username !== "string") return false;
  return USERNAME_REGEX.test(username.trim());
};

module.exports = { USERNAME_REGEX, validateUsername };
