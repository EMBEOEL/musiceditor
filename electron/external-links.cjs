const releasesPath = "/EMBEOEL/musiceditor/releases";

function isAllowedReleaseUrl(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "github.com" &&
      (url.pathname === releasesPath ||
        url.pathname.startsWith(`${releasesPath}/`))
    );
  } catch {
    return false;
  }
}

module.exports = { isAllowedReleaseUrl };
