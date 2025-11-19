import { useEffect, useState } from "react";
import { useDebouncedCallback } from "use-debounce";
import type { FloatingMenuItemProps } from "@/types/index";
import { MinusIcon, PlusIcon, TableIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import { NavigationMenuContent, NavigationMenuItem, NavigationMenuTrigger } from "@/components/ui/navigation-menu";
import { Tooltip } from "@/components/ui/tooltip";

type EditProps = { attr: "rows" | "columns"; value: number };

export default function Table({ currentObject, handleEdit, fields }: FloatingMenuItemProps) {
    const [rows, setRows] = useState(0);
    const [columns, setColumns] = useState(0);

    useEffect(() => {
        setRows(Number(currentObject.rows) || 0);
        setColumns(Number(currentObject.columns) || 0);
    }, [currentObject]);

    const debouncedEdit = useDebouncedCallback(({ attr, value }: EditProps) => {
        handleEdit({ attr, value: String(value) });
    }, 500);

    const handleRowChange = (increment: boolean) => {
        const value = increment ? rows + 1 : Math.max(1, rows - 1);
        setRows(value);
        debouncedEdit({ attr: "rows", value });
    };

    const handleColumnChange = (increment: boolean) => {
        const value = increment ? columns + 1 : Math.max(1, columns - 1);
        setColumns(value);
        debouncedEdit({ attr: "columns", value });
    };

    return (
        <NavigationMenuItem>
            <Tooltip content="Table">
                <NavigationMenuTrigger>
                    <TableIcon />
                </NavigationMenuTrigger>
            </Tooltip>
            <NavigationMenuContent>
                <div className="w-48 grid gap-2">
                    {fields.has("rows") ? (
                        <div className="grid gap-1">
                            <label className="text-xs">Rows</label>
                            <ButtonGroup>
                                <Button variant="outline" size="icon" onClick={() => handleRowChange(false)} disabled={rows <= 1}>
                                    <MinusIcon />
                                </Button>
                                <ButtonGroupSeparator />
                                <Button variant="outline" className="w-30">
                                    {`${rows}`.padStart(2, "0")}
                                </Button>
                                <ButtonGroupSeparator />
                                <Button variant="outline" size="icon" onClick={() => handleRowChange(true)}>
                                    <PlusIcon />
                                </Button>
                            </ButtonGroup>
                        </div>
                    ) : null}
                    {fields.has("columns") ? (
                        <div className="grid gap-1">
                            <label className="text-xs">Columns</label>
                            <ButtonGroup>
                                <Button variant="outline" size="icon" onClick={() => handleColumnChange(false)} disabled={columns <= 1}>
                                    <MinusIcon />
                                </Button>
                                <ButtonGroupSeparator />
                                <Button variant="outline" className="w-30">
                                    {`${columns}`.padStart(2, "0")}
                                </Button>
                                <ButtonGroupSeparator />
                                <Button variant="outline" size="icon" onClick={() => handleColumnChange(true)}>
                                    <PlusIcon />
                                </Button>
                            </ButtonGroup>
                        </div>
                    ) : null}
                </div>
            </NavigationMenuContent>
        </NavigationMenuItem>
    );
}
