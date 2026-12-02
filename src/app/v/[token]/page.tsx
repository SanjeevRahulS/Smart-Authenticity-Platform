import { TokenVerifyClient } from "@/components/TokenVerifyClient";

export default async function VerifyTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  let decodedToken = token;
  try {
    decodedToken = decodeURIComponent(token);
  } catch {
    decodedToken = token;
  }

  return <TokenVerifyClient token={decodedToken} />;
}
