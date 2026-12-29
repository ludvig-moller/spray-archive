import LoggedInOnly from "../components/auth/LoggedInOnly";
import UploadForm from "../components/upload/UploadForm";

export const metadata = { title: "Upload" };

export default function UploadPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="mb-6 text-2xl font-bold">Upload graffiti</h1>
      <LoggedInOnly action="upload graffiti">
        <UploadForm />
      </LoggedInOnly>
    </div>
  );
}
