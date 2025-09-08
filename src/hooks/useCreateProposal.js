import React, { useCallback } from "react";
import useChairPerson from "./useChairPerson";
import { toast } from "sonner";
import { isAddressEqual } from "viem";
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI } from "../config/ABI";

const useCreateProposal = () => {
    const { address } = useAccount();
    const chairPerson = useChairPerson();
    const { writeContractAsync } = useWriteContract();

    return useCallback(
        async (description, recipient, amountInwei, durationInSeconds) => {
            if (!address) {
                toast.error("Not connected", {
                    description: "Kindly connect your address",
                });
                return;
            }
            if (chairPerson && !isAddressEqual(address, chairPerson)) {
                toast.error("Unauthorized", {
                    description:
                        "This action is only available to the chairperson",
                });
                return;
            }

            // Debug logging
            console.log("Creating proposal with args:", {
                description,
                recipient,
                amountInwei: amountInwei.toString(),
                durationInSeconds,
                contractAddress: import.meta.env.VITE_QUADRATIC_GOVERNANCE_VOTING_CONTRACT
            });

            const txHash = await writeContractAsync({
                address: import.meta.env.VITE_QUADRATIC_GOVERNANCE_VOTING_CONTRACT,
                abi: QUADRATIC_GOVERNANCE_VOTING_CONTRACT_ABI,
                functionName: "createProposal",
                args: [description, recipient, amountInwei, durationInSeconds],
            });

            console.log("Transaction submitted with hash:", txHash);

            toast.success("Proposal created successfully!", {
                description: "Your proposal has been submitted to the blockchain.",
            });

            // Return success to indicate the transaction was submitted
            return { success: true, txHash };
        },
        [address, chairPerson, writeContractAsync]
    );
};

export default useCreateProposal;
