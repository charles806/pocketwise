export interface CreateCustomerData {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode?: string;
}

export interface UpgradeCustomerKYCData {
    dateOfBirth: string;
    gender: string;
    bvn: string
}

export interface AnchorAccountNumber {
    id: string;
    type: string;
    attributes: {
        createdAt?: string;
        bank?: {
            id?: string;
            name?: string;
            nipCode?: string;
        };
        isDefault?: boolean;
        accountName?: string;
        permanent?: boolean;
        currency?: string;
        accountNumber: string;
        status?: string;
    };
    relationships?: {
        settlementAccount?: { data?: { id?: string; type?: string } };
        customer?: { data?: { id?: string; type?: string } };
    };
}


export async function baasRequest(method: string, path: string, body?: unknown) {
    const baseUrl = process.env.ANCHOR_BASE_URL;
    const apiKey = process.env.ANCHOR_API_KEY;
    if (!baseUrl || !apiKey) {
        throw new Error("ANCHOR_BASE_URL and ANCHOR_API_KEY must be set in environment variables");
    }

    const url = `${baseUrl}${path}`;
    const headers = {
        "x-anchor-key": apiKey,
        "Content-Type": "application/json",
    };

    const response = await fetch(url, {
        method,
        headers,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });

    if (!response.ok) {
        const errorData = await response.json();
        console.error("[baasRequest] Anchor error response:", JSON.stringify(errorData, null, 2));
        throw Object.assign(
            new Error(errorData.errors?.[0]?.detail || errorData.message || "Anchor API request failed"),
            { statusCode: response.status }
        );
    }

    return response.json();
}

export async function createCustomer(userId: string, data: CreateCustomerData) {
    const payload = {
        data: {
            type: "IndividualCustomer",
            attributes: {
                fullName: {
                    firstName: data.firstName,
                    lastName: data.lastName,
                },
                address: {
                    addressLine_1: data.addressLine1,
                    addressLine_2: data.addressLine2 ?? "",
                    city: data.city,
                    state: data.state,
                    postalCode: data.postalCode ?? "",
                    country: "NG",
                },
                email: data.email,
                phoneNumber: data.phoneNumber,
                metadata: {
                    pocketwise_userId: userId,
                },
            },
        },
    };

    const res = await baasRequest("POST", "/api/v1/customers", payload);

    return res.data.id as string;
}

export async function upgradeCustomerKYC(anchorCustomerId: string, data: UpgradeCustomerKYCData) {
    const payload = {
        data: {
            type: "Verification",
            attributes: {
                level: "TIER_2",
                level2: {
                    bvn: data.bvn,
                    dateOfBirth: data.dateOfBirth,
                    gender: data.gender,
                },
            },
        },
    };

    const res = await baasRequest(
        "POST",
        `/api/v1/customers/${anchorCustomerId}/verification/individual`,
        payload,
    );

    return res.data;
}

export interface UpgradeCustomerTier2Data {
  idDocumentType: string;
  idDocumentFront: string;
  idDocumentBack?: string;
  selfie: string;
}

export async function upgradeCustomerKYCTier2(anchorCustomerId: string, data: UpgradeCustomerTier2Data) {
  const payload = {
    data: {
      type: "Verification",
      attributes: {
        level: "TIER_3",
        level3: {
          idDocumentType: data.idDocumentType,
          idDocumentFront: data.idDocumentFront,
          idDocumentBack: data.idDocumentBack,
          selfie: data.selfie,
        },
      },
    },
  };

  const res = await baasRequest(
    "POST",
    `/api/v1/customers/${anchorCustomerId}/verification/individual`,
    payload,
  );

  return res.data;
}

export async function createDepositAccount(anchorCustomerId: string, userId: string) {
    const payload = {
        data: {
            type: "DepositAccount",
            attributes: {
                productName: "SAVINGS",
                metadata: {
                    pocketwise_userId: userId
                }
            },
            relationships: {
                customer: {
                    data: {
                        id: anchorCustomerId,
                        type: "IndividualCustomer"
                    }
                }
            }
        }
    }

    const res = await baasRequest("POST", "/api/v1/accounts", payload)

    return res.data.id
}

export async function getDepositAccount(anchorAccountId: string) {
    const res = await baasRequest("GET", `/api/v1/accounts/${anchorAccountId}`);
    return res.data;
}

// Anchor: GET /api/v1/accounts/balance/:accountId
// Returns { data: { availableBalance, ledgerBalance } } in kobo (lowest currency unit).
// Used by the admin revenue panel to show the live REVENUE account balance alongside
// internally-tracked fee totals, so reconciliation divergence is immediately visible.
export async function getAccountBalance(
  anchorAccountId: string,
): Promise<{ availableBalance: number; ledgerBalance: number }> {
  const res = await baasRequest(
    "GET",
    `/api/v1/accounts/balance/${anchorAccountId}`,
  );
  return res.data;
}


export async function getAccountNumber(anchorAccountId: string): Promise<AnchorAccountNumber> {
    const res = await baasRequest(
        "GET",
        `/api/v1/account-numbers?AccountId=${encodeURIComponent(anchorAccountId)}`,
    );
    return (res.data ?? [])[0];
}

export interface CustomerVerification {
    status?: string;
    level?: string;
    details?: Array<{ status?: string; type?: string; validatedItems?: unknown[] }>;
}

export async function getCustomerVerification(anchorCustomerId: string): Promise<CustomerVerification | undefined> {
    const res = await baasRequest("GET", `/api/v1/customers/${anchorCustomerId}`);
    return res?.data?.attributes?.verification;
}

export interface DepositAccountDetails {
    depositAccountId: string;
    nuban: string;
    bankName?: string;
    accountName?: string;
}

export interface FreezeAccountData {
    freezeReason: string;
    freezeDescription: string;
}

export async function freezeDepositAccount(anchorAccountId: string, data: FreezeAccountData) {
    const payload = {
        data: {
            type: "DepositAccount",
            attributes: {
                freezeReason: data.freezeReason,
                freezeDescription: data.freezeDescription,
            },
        },
    };

    const res = await baasRequest("POST", `/api/v1/accounts/${anchorAccountId}/freeze`, payload);
    return res.data;
}

export async function unfreezeDepositAccount(anchorAccountId: string) {
    const payload = {
        data: {
            id: anchorAccountId,
            type: "DepositAccount",
            attributes: {},
        },
    };

    const res = await baasRequest("POST", "/api/v1/accounts/unfreeze", payload);
    return res.data;
}

export async function updateDepositAccountMetadata(anchorAccountId: string, metadata: Record<string, string>) {
    const payload = {
        data: {
            type: "DepositAccount",
            attributes: {
                metadata,
            },
        },
    };

    const res = await baasRequest("PATCH", `/api/v1/accounts/${anchorAccountId}`, payload);
    return res.data;
}

export async function createDepositAccountWithDetails(
    anchorCustomerId: string,
    userId: string,
): Promise<DepositAccountDetails> {
    const depositAccountId = await createDepositAccount(anchorCustomerId, userId);

    let bankName: string | undefined;
    let accountName: string | undefined;
    try {
        const account = await getDepositAccount(depositAccountId);
        bankName = account?.attributes?.bank?.name;
        accountName = account?.attributes?.accountName;
    } catch (error) {
        console.error("[baas] Failed to fetch deposit account metadata:", error);
    }

    let nuban = "";
    try {
        const accountNumber = await getAccountNumber(depositAccountId);
        nuban = accountNumber?.attributes?.accountNumber ?? "";
    } catch (error) {
        console.error("[baas] Failed to fetch account number:", error);
    }

    return {
        depositAccountId,
        nuban,
        ...(bankName ? { bankName } : {}),
        ...(accountName ? { accountName } : {}),
    };
}

export async function createCounterParty(bankCode: string, accountNumber: string, accountName: string) {
    const payload = {
        data: {
            type: "CounterParty",
            attributes: {
                bankCode,
                accountNumber,
                accountName,
                verifyName: true
            }
        }
    }

    const res = await baasRequest("POST", "/api/v1/counterparties", payload)

    return {
        id: res.data.id as string,
        type: res.data.type as string,
        accountName: (res.data?.attributes?.accountName as string) || accountName,
    }
}

export async function getCounterParty(counterPartyId: string) {
    const res = await baasRequest("GET", `/api/v1/counterparties/${counterPartyId}`)
    return res
}

export interface VerifiedBankAccount {
    accountName: string;
    accountNumber: string;
    bankName?: string;
}

export async function verifyBankAccount(bankCode: string, accountNumber: string): Promise<VerifiedBankAccount> {
    const res = await baasRequest(
        "GET",
        `/api/v1/payments/verify-account/${encodeURIComponent(bankCode)}/${encodeURIComponent(accountNumber)}`,
    );

    const attributes = res?.data?.attributes ?? {};
    return {
        accountName: attributes.accountName || "",
        accountNumber: attributes.accountNumber || accountNumber,
        bankName: attributes.bank?.name,
    };
}

export interface BankItem {
    bankCode: string;
    bankName: string;
}

interface AnchorBankAttributes {
    name?: string;
    cbnCode?: string;
    nipCode?: string;
}

interface AnchorBank {
    attributes?: AnchorBankAttributes;
}

export async function fetchBanks(): Promise<BankItem[]> {
    const res = await baasRequest("GET", "/api/v1/banks");

    const rawBanks: AnchorBank[] = Array.isArray(res?.data) ? res.data : [];

    const banks: BankItem[] = rawBanks
        .filter((bank) => bank.attributes?.name)
        .map((bank) => ({
            bankCode: bank.attributes!.cbnCode || bank.attributes!.nipCode || "",
            bankName: bank.attributes!.name!,
        }))
        .filter((bank) => bank.bankCode)
        .sort((a, b) => a.bankName.localeCompare(b.bankName));

    return banks;
}

export async function initiateNIPTransfer(sourceAccountId: string, counterPartyId: string, amountInKobo: number, reason: string, reference: string) {
    const payload = {
        data: {
            type: "NIPTransfer",
            attributes: {
                amount: amountInKobo,
                currency: "NGN",
                reason,
                reference
            },
            relationships: {
                account: {
                    data: { id: sourceAccountId, type: "DepositAccount" }
                },
                counterParty: {
                    data: { id: counterPartyId, type: "CounterParty" }
                }
            }
        }
    }

    const response = await baasRequest("POST", "/api/v1/transfers", payload)

    return response.data.id as string
}

// Charges a customer's real DepositAccount and settles the amount into the
// organization's REVENUE account — no separate settlement call needed.
// `amountInKobo` must be the fee in the lowest currency unit (kobo for NGN).
// Returns the CustomerFee id, persisted on Transaction.feeRef as the
// anti-double-charge guard.
export async function createCustomFee(accountId: string, amountInKobo: number, description: string) {
    const payload = {
        data: {
            type: "CustomerFee",
            attributes: {
                currency: "NGN",
                amount: amountInKobo,
                description
            },
            relationships: {
                account: {
                    data: { id: accountId, type: "DepositAccount" }
                }
            }
        }
    }

    const response = await baasRequest("POST", "/api/v1/fee/custom-fee", payload)

    return response.data.id as string
}

// Fetches a single fee charged by the organization. Used for reconciliation
// when the synchronous fee charge fails after a successful transfer — ops can
// confirm whether the fee was actually charged before collecting manually.
export async function getCustomFee(feeId: string) {
    const response = await baasRequest(
        "GET",
        `/api/v1/fee/charged-by-organization/${encodeURIComponent(feeId)}`
    )

    return response.data
}

export async function initiateBookTransfer(sourceAccountId: string, destinationAccountId: string, amountInKobo: number, reason: string, reference: string) {
    const payload = {
        data: {
            type: "BookTransfer",
            attributes: {
                amount: amountInKobo,
                currency: "NGN",
                reason,
                reference
            },
            relationships: {
                account: {
                    data: { id: sourceAccountId, type: "DepositAccount" }
                },
                destinationAccount: {
                    data: { id: destinationAccountId, type: "DepositAccount" }
                }
            }
        }
    }

    const response = await baasRequest("POST", "/api/v1/transfers", payload)

    return response.data.id as string
}

export interface RewardsAccountId {
    id: string;
    type: "DepositAccount";
}

// Create an Anchor Reward — a ledger-moved credit from MASTER to the user's
// deposit account, labelled as a Reward (distinct from a transfer/fee) for
// reporting. Amount is in the LOWEST currency unit (kobo for NGN). The source
// MUST be the org's MASTER account (ANCHOR_REWARDS_SOURCE_ACCOUNT_ID), which
// funds every reward; the reward fails at Anchor with "Insufficient funds" if
// that account isn't funded.
export async function createReward(
    sourceAccountId: string,
    destinationAccountId: string,
    amountInKobo: number,
    description: string,
    metadata: Record<string, string>,
) {
    const payload = {
        data: {
            type: "Reward",
            attributes: {
                description,
                currency: "NGN",
                amount: amountInKobo,
                metadata,
            },
            relationships: {
                sourceAccount: {
                    data: { id: sourceAccountId, type: "DepositAccount" },
                },
                destinationAccount: {
                    data: { id: destinationAccountId, type: "DepositAccount" },
                },
            },
        },
    };

    const res = await baasRequest("POST", "/api/v1/rewards", payload);

    // The id is persisted as Transaction.baasRef — the same correlation field
    // used for transfers — so reward status can be looked up later and a
    // backing transaction row linked to it.
    return {
        id: res.data.id as string,
        status: res.data.attributes?.status as string | undefined,
    };
}

// Fetch the live status of a Reward. Anchor fires NO webhook when a reward's
// status changes (its event-types list has no reward.* events), so completion
// can only be detected by polling this endpoint — the reward-reconciliation
// QStash job does exactly that.
export async function getReward(rewardId: string) {
    const res = await baasRequest("GET", `/api/v1/rewards/${rewardId}`);
    return {
        id: res.data.id as string,
        status: res.data.attributes?.status as string | undefined,
    };
}
