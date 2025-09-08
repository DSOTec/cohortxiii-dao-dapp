import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { DateTimePicker } from "../DateTimePicker";
import useCreateProposal from "../../hooks/useCreateProposal";
import { useAccount } from "wagmi";
import { parseEther } from "viem";
import useEnhancedBalances from "../../hooks/useEnhancedBalances";

// Replace with your DAO's token contract
const TOKEN_ADDRESS = "0x5ead170FCDd8D88AcF81c8B24d6174DE8CB6CDDA";

export function CreateProposalModal() {
    const [description, setDescription] = useState("");
    const [recipient, setRecipient] = useState("");
    const [amount, setAmount] = useState("");
    const [currency, setCurrency] = useState("ETH"); // ETH or TOKEN
    const [deadline, setDeadline] = useState();
    const [error, setError] = useState(null);
    const [isOpen, setIsOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const createProposal = useCreateProposal();
    const { address } = useAccount();

    // Enhanced balances with live updates
    const { ethBalance, tokenBalance, tokenSymbol, isLoading: balancesLoading } = useEnhancedBalances(address, TOKEN_ADDRESS);

    const clearForm = () => {
        setDescription("");
        setRecipient("");
        setAmount("");
        setCurrency("ETH");
        setDeadline();
        setError(null);
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        setError(null);
        setIsSubmitting(true);

        try {
            // Basic field validation
            if (!description.trim()) {
                setError("Please enter a description.");
                return;
            }

            if (!recipient.trim()) {
                setError("Please enter a recipient address.");
                return;
            }

            if (!amount || Number(amount) <= 0) {
                setError("Please enter a valid amount.");
                return;
            }

            // Convert entered amount (assuming 18 decimals)
            const amountWei = parseEther(amount);

            // 1. Ensure ETH balance is fetched
            if (!ethBalance) {
                setError("Unable to fetch your ETH balance. Please connect your wallet.");
                return;
            }

            console.log("ETH Balance:", ethBalance.formatted, "ETH");
            console.log("ETH Balance Value:", ethBalance.value.toString());
            console.log("Currency:", currency);
            console.log("Amount Wei:", amountWei.toString());

            // 2. Ensure enough ETH for gas
            if (ethBalance.value < parseEther("0.001")) {
                setError(`Not enough ETH to cover gas fees. You have ${ethBalance.formatted} ETH, but need at least 0.001 ETH.`);
                return;
            }

            // 3. Check balance based on currency type
            if (currency === "ETH") {
                // For ETH proposals, check if user has enough ETH (amount + gas)
                const totalNeeded = amountWei + parseEther("0.001"); // amount + gas buffer
                if (ethBalance.value < totalNeeded) {
                    setError(`Insufficient ETH balance. You have ${ethBalance.formatted} ETH, but need ${(Number(amount) + 0.001).toFixed(4)} ETH (including gas).`);
                    return;
                }
            } else {
                // For TOKEN proposals, ensure token balance is fetched and sufficient
                if (tokenBalance === undefined) {
                    setError("Unable to fetch your token balance.");
                    return;
                }
                
                console.log("Token Balance:", tokenBalance.toString());
                
                if (tokenBalance < amountWei) {
                    const tokenBalanceFormatted = (Number(tokenBalance) / 1e18).toFixed(4);
                    setError(`Insufficient token balance. You have ${tokenBalanceFormatted} tokens, but need ${amount} tokens.`);
                    return;
                }
            }

            // 5. Check if deadline is set
            if (!deadline) {
                setError("Please select a deadline.");
                return;
            }

            // 6. Proceed with proposal creation
            await createProposal(
                description,
                recipient,
                amountWei,
                Math.floor(deadline.getTime() / 1000)
            );

            // Success: close modal and clear form
            setIsOpen(false);
            clearForm();
            setIsSubmitting(false);
        } catch (err) {
            console.error("Transaction error:", err);
            
            // Enhanced error handling
            let errorMessage = "Transaction failed";
            
            if (err.message) {
                if (err.message.includes("insufficient funds")) {
                    errorMessage = "Insufficient funds for transaction";
                } else if (err.message.includes("user rejected")) {
                    errorMessage = "Transaction was rejected by user";
                } else if (err.message.includes("gas")) {
                    errorMessage = "Gas estimation failed or insufficient gas";
                } else if (err.message.includes("revert")) {
                    errorMessage = "Transaction reverted: " + err.message;
                } else {
                    errorMessage = err.message;
                }
            }
            
            setError(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" onClick={() => setIsOpen(true)}>Create Proposal</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <form onSubmit={handleCreate}>
                    <DialogHeader>
                        <DialogTitle>Create a new Proposal</DialogTitle>
                        <DialogDescription>
                            Create a new proposal to be executed once all
                            requirements are reached
                        </DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-4">
                        <div className="grid gap-3">
                            <Label htmlFor="description">Description</Label>
                            <Input
                                id="description"
                                placeholder="description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                            />
                        </div>

                        <div className="grid gap-3">
                            <Label htmlFor="recipient">Recipient</Label>
                            <Input
                                id="recipient"
                                placeholder="0x..."
                                value={recipient}
                                onChange={(e) => setRecipient(e.target.value)}
                            />
                        </div>

                        <div className="grid gap-3">
                            <Label htmlFor="currency">Currency</Label>
                            <select
                                id="currency"
                                value={currency}
                                onChange={(e) => setCurrency(e.target.value)}
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <option value="ETH">ETH</option>
                                <option value="TOKEN">Token</option>
                            </select>
                        </div>

                        <div className="grid gap-3">
                            <Label htmlFor="amount">Amount ({currency})</Label>
                            <Input
                                id="amount"
                                placeholder={`Enter ${currency.toLowerCase()} amount`}
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                            />
                        </div>

                        <div className="grid gap-3">
                            <Label htmlFor="deadline">Deadline</Label>
                            <DateTimePicker
                                date={deadline}
                                setDate={setDeadline}
                            />
                        </div>

                        {/* Error message */}
                        {error && (
                            <p className="text-red-500 text-sm">{error}</p>
                        )}
                    </div>

                    <DialogFooter className="w-full">
                        <Button 
                            className="w-full" 
                            type="submit"
                            disabled={isSubmitting || balancesLoading}
                        >
                            {isSubmitting ? "Creating Proposal..." : "Create Proposal"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
