using System.Diagnostics;
using Xunit;

namespace MyPackage.Tests;

/// <summary>
/// Tests for the Calculator class.
/// </summary>
public class CalculatorTests
{
    /// <summary>
    /// Tests for the Add method.
    /// </summary>
    public class AddTests
    {
        /// <summary>
        /// Verifies the sum of two positive numbers.
        /// </summary>
        [Fact]
        public void Add_PositiveNumbers_ReturnsCorrectSum()
        {
            var result = Calculator.Add(2, 3);

            Assert.Equal(5, result);
        }

        /// <summary>
        /// Verifies that adding two negative numbers produces the expected negative sum.
        /// </summary>
        [Fact]
        public void Add_NegativeNumbers_ReturnsCorrectSum()
        {
            var result = Calculator.Add(-1, -2);

            Assert.Equal(-3, result);
        }

        /// <summary>
        /// Verifies that adding zero leaves a number unchanged.
        /// </summary>
        [Fact]
        public void Add_Zero_ReturnsOriginalNumber()
        {
            var result = Calculator.Add(5, 0);

            Assert.Equal(5, result);
        }

        /// <summary>
        /// Verifies addition with operands in the millions.
        /// </summary>
        [Fact]
        public void Add_LargeNumbers_ReturnsCorrectSum()
        {
            var result = Calculator.Add(1_000_000, 2_000_000);

            Assert.Equal(3_000_000, result);
        }

        /// <summary>
        /// Verifies addition across several inputs, including the largest representable result.
        /// </summary>
        /// <param name="a">The first addend.</param>
        /// <param name="b">The second addend.</param>
        /// <param name="expected">The expected sum.</param>
        [Theory]
        [InlineData(10, 20, 30)]
        [InlineData(-100, 50, -50)]
        [InlineData(0, 0, 0)]
        [InlineData(long.MaxValue - 1, 1, long.MaxValue)]
        public void Add_VariousInputs_ReturnsExpectedResult(long a, long b, long expected)
        {
            var result = Calculator.Add(a, b);

            Assert.Equal(expected, result);
        }
    }

    /// <summary>
    /// Tests for the Multiply method.
    /// </summary>
    public class MultiplyTests
    {
        /// <summary>
        /// Verifies the product of two positive numbers.
        /// </summary>
        [Fact]
        public void Multiply_PositiveNumbers_ReturnsCorrectProduct()
        {
            var result = Calculator.Multiply(2, 3);

            Assert.Equal(6, result);
        }

        /// <summary>
        /// Verifies that multiplying by zero produces zero.
        /// </summary>
        [Fact]
        public void Multiply_ByZero_ReturnsZero()
        {
            var result = Calculator.Multiply(5, 0);

            Assert.Equal(0, result);
        }

        /// <summary>
        /// Verifies the product of a negative number and a positive number.
        /// </summary>
        [Fact]
        public void Multiply_NegativeNumbers_ReturnsCorrectProduct()
        {
            var result = Calculator.Multiply(-2, 3);

            Assert.Equal(-6, result);
        }

        /// <summary>
        /// Verifies that multiplying two negatives produces the expected positive product.
        /// </summary>
        [Fact]
        public void Multiply_TwoNegatives_ReturnsPositive()
        {
            var result = Calculator.Multiply(-2, -3);

            Assert.Equal(6, result);
        }

        /// <summary>
        /// Verifies multiplication across several operand pairs.
        /// </summary>
        /// <param name="a">The first factor.</param>
        /// <param name="b">The second factor.</param>
        /// <param name="expected">The expected product.</param>
        [Theory]
        [InlineData(10, 20, 200)]
        [InlineData(-10, -20, 200)]
        [InlineData(1_000, 1_000_000, 1_000_000_000)]
        [InlineData(1, 1, 1)]
        public void Multiply_VariousInputs_ReturnsExpectedResult(long a, long b, long expected)
        {
            var result = Calculator.Multiply(a, b);

            Assert.Equal(expected, result);
        }
    }

    /// <summary>
    /// Tests for the DelayAsync method.
    /// </summary>
    public class DelayAsyncTests
    {
        /// <summary>
        /// Verifies that a delay lasts at least as long as requested.
        /// </summary>
        /// <param name="seconds">Requested duration, including a fractional millisecond.</param>
        /// <returns>A task that completes when the minimum duration has been verified.</returns>
        [Theory]
        [InlineData(0.1)]
        [InlineData(0.0009)]
        public async Task DelayAsync_WaitsMinimumTime(double seconds)
        {
            var start = Stopwatch.GetTimestamp();

            await Calculator.DelayAsync(seconds, TestContext.Current.CancellationToken);

            var elapsed = Stopwatch.GetElapsedTime(start);
            Assert.True(elapsed >= TimeSpan.FromSeconds(seconds), $"Expected at least {seconds}s, waited {elapsed.TotalSeconds:F7}s");
        }

        /// <summary>
        /// Verifies that a zero-second delay completes in under one tenth of a second.
        /// </summary>
        /// <returns>A task that completes when the zero delay has been verified.</returns>
        [Fact]
        public async Task DelayAsync_ZeroDelay_CompletesQuickly()
        {
            var start = Stopwatch.GetTimestamp();

            await Calculator.DelayAsync(0.0, TestContext.Current.CancellationToken);

            var elapsed = Stopwatch.GetElapsedTime(start);
            Assert.True(elapsed.TotalSeconds < 0.1, $"Zero delay should complete quickly, but took {elapsed.TotalSeconds:F4}s");
        }

        /// <summary>
        /// Verifies that a pre-canceled token causes the delay to throw.
        /// </summary>
        /// <returns>A task that completes when the cancellation has been verified.</returns>
        [Fact]
        public async Task DelayAsync_CancellationToken_ThrowsWhenCancelled()
        {
            using var cts = new CancellationTokenSource();
            cts.Cancel();

            await Assert.ThrowsAsync<TaskCanceledException>(
                () => Calculator.DelayAsync(10.0, cts.Token));
        }
    }
}
