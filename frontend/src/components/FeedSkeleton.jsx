const FeedSkeleton = () => (
  <div className="skeleton-list" aria-hidden="true">
    {[1, 2, 3].map((item) => (
      <div key={item} className="card skeleton-card">
        <div className="skeleton avatar-skel" />
        <div className="skeleton line wide" />
        <div className="skeleton line" />
        <div className="skeleton image-skel" />
      </div>
    ))}
  </div>
);

export default FeedSkeleton;
