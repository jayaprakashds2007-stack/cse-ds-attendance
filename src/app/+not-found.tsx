import { Redirect } from 'expo-router';

/** Any unknown link (old deep link, web path) goes back to Today. */
export default function NotFound() {
  return <Redirect href="/" />;
}
