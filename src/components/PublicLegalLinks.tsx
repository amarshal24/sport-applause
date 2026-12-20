import { Link } from "react-router-dom";

export default function PublicLegalLinks() {
  return (
    <>
      <Link to="/community-guidelines" className="hover:text-foreground transition-colors">Community Guidelines</Link>
      <Link to="/support" className="hover:text-foreground transition-colors">Support</Link>
      <Link to="/copyright" className="hover:text-foreground transition-colors">Copyright</Link>
      <Link to="/terms" className="hover:text-foreground transition-colors">Terms</Link>
      <Link to="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
      <Link to="/unsubscribe" className="hover:text-foreground transition-colors">Unsubscribe</Link>
    </>
  );
}
