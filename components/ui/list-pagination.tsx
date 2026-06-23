"use client";

type ListPaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
};

export function ListPagination({ page, pageSize, total, onPageChange }: ListPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = total === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(total, safePage * pageSize);

  return (
    <div className="list-pagination">
      <span className="mono dim">{start}-{end} / {total}</span>
      <div className="list-pagination-actions">
        <button className="btn sm ghost" onClick={() => onPageChange(1)} disabled={safePage <= 1}>First</button>
        <button className="btn sm ghost" onClick={() => onPageChange(safePage - 1)} disabled={safePage <= 1}>Prev</button>
        <span className="mono dim">{safePage} / {totalPages}</span>
        <button className="btn sm ghost" onClick={() => onPageChange(safePage + 1)} disabled={safePage >= totalPages}>Next</button>
        <button className="btn sm ghost" onClick={() => onPageChange(totalPages)} disabled={safePage >= totalPages}>Last</button>
      </div>
    </div>
  );
}
