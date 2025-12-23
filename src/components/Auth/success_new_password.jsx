import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

function SuccessMessage() {
  return (
    <section className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-[340px] rounded-[16px] bg-white p-6 text-left shadow-sm">
        <h1 className="text-[24px] font-[650] text-[#1D1D1E]">
          Password updated
        </h1>
        <p className="mt-2 text-[14px] text-[#747479]">
          Your new password has been saved successfully.
        </p>
        <Button
          asChild
          className="mt-6 w-full bg-[#E73C50] text-white hover:bg-[#E73C50]"
        >
          <Link to="/">Back to login</Link>
        </Button>
      </div>
    </section>
  );
}

export default SuccessMessage;
