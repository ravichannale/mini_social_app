const colorFromName = (name = '') => {
  const palette = ['#1d6fe8', '#0ea5e9', '#2563eb', '#3b82f6', '#0284c7'];
  const index = name.split('').reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return palette[index % palette.length];
};

const Avatar = ({ username = 'U', size = 42 }) => {
  const initial = username.trim().charAt(0).toUpperCase() || 'U';
  return (
    <span
      className="avatar"
      style={{ width: size, height: size, fontSize: size * 0.4, background: colorFromName(username) }}
      aria-hidden="true"
    >
      {initial}
    </span>
  );
};

export default Avatar;
